import { COMECA_COMO } from '../movimento/movimento.ts'
import type { Letra } from '../reconhecimento/alfabeto.ts'
import type { Montagem } from '../texto/montagem.ts'

/**
 * Uma rodada de prática: o app pede uma letra ou um sinal por vez e anota o que leu. Só as regras do
 * jogo ficam aqui; quem lê é o mesmo código dos modos Letras e Sinais.
 */

export type OQue = 'letras' | 'sinais'

/** Quanto tempo cada pedido fica na tela. */
export const LIMITE_MS: Record<OQue, number> = { letras: 12_000, sinais: 20_000 }
/** Quanto tempo a resposta fica na tela antes do próximo pedido: dá para soltar a mão e ler. */
export const PAUSA_MS = 1800
/** O máximo que um passo do relógio vale: uma página travada não gasta o tempo de ninguém. */
const MAIOR_PASSO_MS = 500

export interface Pedido {
  alvo: string
  /** O que foi lido antes do acerto, na ordem. */
  lidos: string[]
  /** Sinais feitos que o app não reconheceu. */
  semResposta: number
  /** Null enquanto o pedido não termina. */
  fim: 'acertou' | 'tempo' | 'pulou' | null
}

export interface Rodada {
  oQue: OQue
  pedidos: Pedido[]
  atual: number
  fase: 'fazendo' | 'resposta' | 'fim'
  pausada: boolean
  /** Há quanto tempo esta fase dura. */
  ms: number
  ultimo: number | null
  /** As mãos começaram a se mexer depois que o pedido apareceu. */
  sinalizou: boolean
}

export type Passo =
  | { tipo: 'tempo'; agora: number }
  /** Uma letra que entrou no texto, ou um sinal reconhecido. */
  | { tipo: 'leu'; lido: string }
  | { tipo: 'sinalizando' }
  | { tipo: 'nao-reconheceu' }
  | { tipo: 'pausar' }
  | { tipo: 'pular' }
  | { tipo: 'encerrar' }

/** As letras que aparecem com a mão parada antes do movimento desta. */
const comecoDe = (alvo: string): readonly string[] => COMECA_COMO[alvo as Letra] ?? []

export function comecar(oQue: OQue, alvos: readonly string[]): Rodada {
  return {
    oQue,
    pedidos: alvos.map((alvo) => ({ alvo, lidos: [], semResposta: 0, fim: null })),
    atual: 0,
    fase: 'fazendo',
    pausada: false,
    ms: 0,
    ultimo: null,
    sinalizou: false,
  }
}

/** Muda o pedido que está na tela. */
function mudar(rodada: Rodada, mudanca: Partial<Pedido>): Rodada {
  const pedidos = rodada.pedidos.map((pedido, i) => (i === rodada.atual ? { ...pedido, ...mudanca } : pedido))
  return { ...rodada, pedidos, sinalizou: false, ...(mudanca.fim && { fase: 'resposta', ms: 0 }) }
}

export function avancar(rodada: Rodada, passo: Passo): Rodada {
  if (rodada.fase === 'fim') return rodada
  if (passo.tipo === 'encerrar') return { ...rodada, fase: 'fim' }
  if (passo.tipo === 'pausar') return { ...rodada, pausada: !rodada.pausada }
  if (passo.tipo === 'tempo') return contarTempo(rodada, passo.agora)
  if (rodada.fase !== 'fazendo') return rodada
  if (passo.tipo === 'pular') return mudar(rodada, { fim: 'pulou' })
  if (rodada.pausada) return rodada

  const pedido = rodada.pedidos[rodada.atual]
  if (passo.tipo === 'sinalizando') return { ...rodada, sinalizou: true }
  // um movimento que já vinha de antes, como baixar as mãos do pedido anterior, não conta
  if (rodada.oQue === 'sinais' && !rodada.sinalizou) return rodada
  if (passo.tipo === 'nao-reconheceu') return mudar(rodada, { semResposta: pedido.semResposta + 1 })
  if (passo.lido === pedido.alvo) return mudar(rodada, { fim: 'acertou' })
  if (rodada.oQue === 'letras' && ficouDoAnterior(rodada, passo.lido)) return rodada
  return mudar(rodada, { lidos: [...pedido.lidos, passo.lido] })
}

/** A mão que ainda não foi solta desde o pedido anterior. */
function ficouDoAnterior({ pedidos, atual }: Rodada, lido: string) {
  const antes = pedidos[atual - 1]
  return antes !== undefined && [antes.alvo, antes.lidos.at(-1), ...comecoDe(antes.alvo)].includes(lido)
}

function contarTempo(rodada: Rodada, agora: number): Rodada {
  const passou = rodada.ultimo === null || rodada.pausada ? 0 : Math.min(agora - rodada.ultimo, MAIOR_PASSO_MS)
  const ms = rodada.ms + passou
  const andou = { ...rodada, ms, ultimo: agora }
  if (rodada.fase === 'fazendo') {
    return ms >= LIMITE_MS[rodada.oQue] ? mudar(andou, { fim: 'tempo' }) : andou
  }
  if (ms < PAUSA_MS) return andou
  const acabou = rodada.atual === rodada.pedidos.length - 1
  if (acabou) return { ...andou, fase: 'fim' }
  return { ...andou, atual: rodada.atual + 1, fase: 'fazendo', ms: 0, sinalizou: false }
}

/** O que foi lido no lugar do pedido, sem a mão que só espera o movimento. */
export const trocas = ({ alvo, lidos }: Pedido) => lidos.filter((lido) => !comecoDe(alvo).includes(lido))

export const deuDePrimeira = (pedido: Pedido) =>
  pedido.fim === 'acertou' && pedido.semResposta === 0 && trocas(pedido).length === 0

/** Só entram os pedidos que terminaram: encerrar antes não vira erro. */
export function contar({ pedidos }: Rodada) {
  const feitos = pedidos.filter(({ fim }) => fim !== null)
  const quantos = (regra: (pedido: Pedido) => boolean) => feitos.filter(regra).length
  const dePrimeira = quantos(deuDePrimeira)
  return {
    feitos: feitos.length,
    dePrimeira,
    depois: quantos(({ fim }) => fim === 'acertou') - dePrimeira,
    naoSairam: quantos(({ fim }) => fim === 'tempo'),
    pulados: quantos(({ fim }) => fim === 'pulou'),
  }
}

/** "Z (leu D)", "SIM (2 vezes sem resposta)" ou só o nome. */
export function descrever({ alvo, lidos, semResposta }: Pedido) {
  const partes = []
  if (lidos.length) partes.push(`leu ${lidos.join(', ')}`)
  if (semResposta) partes.push(`${semResposta} ${semResposta === 1 ? 'vez' : 'vezes'} sem resposta`)
  return partes.length ? `${alvo} (${partes.join('; ')})` : alvo
}

/** Os pedidos que terminaram, separados pelo que aconteceu. */
export function separar({ pedidos }: Rodada) {
  return {
    dePrimeira: pedidos.filter(deuDePrimeira),
    depois: pedidos.filter((pedido) => pedido.fim === 'acertou' && !deuDePrimeira(pedido)),
    naoSairam: pedidos.filter(({ fim }) => fim === 'tempo'),
    pulados: pedidos.filter(({ fim }) => fim === 'pulou'),
  }
}

export const RESSALVA =
  'O placar mede a pessoa e o app juntos: um erro pode ser do sinal feito ou da leitura.'

/** O placar em texto, para a pessoa copiar e mandar se quiser. Não leva nome nem imagem. */
export function escreverPlacar(
  rodada: Rodada,
  { data, versao, endereco }: { data: string; versao: string; endereco: string },
) {
  const { feitos, dePrimeira } = contar(rodada)
  const { depois, naoSairam, pulados, ...resto } = separar(rodada)
  const lista = (nome: string, pedidos: Pedido[], como: (pedido: Pedido) => string) =>
    pedidos.length ? [`${nome}: ${pedidos.map(como).join('; ')}`] : []
  return [
    `Praticar ${rodada.oQue === 'letras' ? 'letras' : 'sinais'} de Libras, ${data}`,
    `De primeira: ${dePrimeira} de ${feitos}`,
    ...lista('Saíram de primeira', resto.dePrimeira, ({ alvo }) => alvo),
    ...lista('Saíram depois', depois, descrever),
    ...lista('Não saíram', naoSairam, descrever),
    ...lista('Puladas', pulados, descrever),
    `${RESSALVA} App na versão ${versao}.`,
    endereco,
  ].join('\n')
}

/** Duas letras que começam com a mesma mão: seguidas, a segunda sairia sem a pessoa se mexer. */
const mesmaMao = (a: string, b: string) => comecoDe(a).includes(b) || comecoDe(b).includes(a)

/** Embaralha sem repetir, evitando pôr em seguida letras que começam com a mesma mão. */
export function sortear(todos: readonly string[], quantos = todos.length): string[] {
  let alvos: string[] = []
  // com muitas letras, dá certo em poucas tentativas; com duas ou três pode não haver jeito
  for (let vez = 0; vez < 200; vez++) {
    alvos = [...todos]
    for (let i = alvos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[alvos[i], alvos[j]] = [alvos[j], alvos[i]]
    }
    alvos = alvos.slice(0, quantos)
    if (!alvos.some((alvo, i) => i > 0 && mesmaMao(alvos[i - 1], alvo))) break
  }
  return alvos
}

/** A letra que a montagem acabou de escrever, ou null se o texto não mudou. */
export const letraQueEntrou = (antes: Montagem, depois: Montagem) =>
  depois.texto !== antes.texto ? (depois.texto.at(-1) ?? null) : null
