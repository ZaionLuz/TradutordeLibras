import { useEffect, useReducer, useRef, useState, type RefObject } from 'react'
import type { Quadro } from '../maos/quadro.ts'
import { carregarModelo } from '../modelo/carregar.ts'
import { criarReconhecedor } from '../modelo/reconhecedor.ts'
import { ALFABETO, type Letra } from '../reconhecimento/alfabeto.ts'
import Mao from '../sinais/Mao.tsx'
import { SINAIS } from '../sinais/sinais.ts'
import BotaoCopiar from '../texto/BotaoCopiar.tsx'
import { hoje } from '../texto/hoje.ts'
import { montar, MONTAGEM_VAZIA, progresso, type Acao } from '../texto/montagem.ts'
import Animacao from '../vocabulario/Animacao.tsx'
import { carregarExemplos, carregarModeloDosSinais } from '../vocabulario/carregar.ts'
import type { Exemplo } from '../vocabulario/exemplo.ts'
import { criarLeitorDeSinais } from '../vocabulario/leitor.ts'
import { escreverSinal } from '../vocabulario/nome.ts'
import type { Momento } from '../vocabulario/trecho.ts'
import {
  avancar, comecar, contar, descrever, deuDePrimeira, escreverPlacar, letraQueEntrou, LIMITE_MS, RESSALVA,
  separar, sortear, type OQue, type Passo, type Pedido, type Rodada,
} from './rodada.ts'

const POUCOS = 10
const ENDERECO = 'https://zaionluz.github.io/TradutordeLibras/'

type Acionar = Passo | { tipo: 'comecar'; oQue: OQue; alvos: string[] } | { tipo: 'sair' }

function reduzir(rodada: Rodada | null, acao: Acionar): Rodada | null {
  if (acao.tipo === 'comecar') return comecar(acao.oQue, acao.alvos)
  if (acao.tipo === 'sair') return null
  return rodada && avancar(rodada, acao)
}

interface Props {
  ligada: boolean
  cameraPronta: boolean
  /** Os sinais que o app conhece; null quando ele só lê letras. */
  sinais: readonly string[] | null
  oQue: OQue
  mudarOQue: (oQue: OQue) => void
  aoQuadroRef: RefObject<((quadro: Quadro | null) => void) | null>
  aoMomentoRef: RefObject<((momento: Momento) => void) | null>
}

/** O app pede, a pessoa faz para a câmera, e no fim sai o placar. */
export default function Pratica(props: Props) {
  const { ligada, cameraPronta, sinais, oQue, mudarOQue, aoQuadroRef, aoMomentoRef } = props
  const [rodada, acionar] = useReducer(reduzir, null)
  const [esquerda, setEsquerda] = useState(false)
  const [preparado, setPreparado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [exemplos, setExemplos] = useState<Record<string, Exemplo> | null>(null)
  /** O que a câmera está vendo agora: a letra e quanto falta para ela contar, ou um sinal em andamento. */
  const [vendo, setVendo] = useState<{ nome: string; andamento: number } | null>(null)
  const secaoRef = useRef<HTMLElement>(null)

  const jogando = rodada !== null && rodada.fase !== 'fim'
  const lendo = jogando && cameraPronta
  const etapa = rodada === null ? 'escolha' : jogando ? 'jogo' : 'placar'

  // o botão clicado some com a etapa anterior: o foco do teclado vai para o que ficou no lugar
  const etapaAnterior = useRef(etapa)
  useEffect(() => {
    if (etapaAnterior.current !== etapa) secaoRef.current?.focus({ preventScroll: true })
    etapaAnterior.current = etapa
  }, [etapa])

  useEffect(() => {
    if (!lendo) return
    let encerrado = false
    let parar = () => {}
    const falhar = (falha: unknown) => {
      if (!encerrado) setErro(`O reconhecimento parou. ${falha instanceof Error ? falha.message : falha}`)
    }

    async function lerLetras() {
      const modelo = await carregarModelo()
      if (encerrado) return
      if (!modelo) throw new Error('Ainda não há um modelo treinado.')
      let montagem = MONTAGEM_VAZIA
      const somar = (acao: Acao) => {
        const depois = montar(montagem, acao)
        const lido = letraQueEntrou(montagem, depois)
        montagem = depois
        if (lido) acionar({ tipo: 'leu', lido })
      }
      const reconhecedor = criarReconhecedor(
        modelo,
        (leitura, agora) => {
          if (leitura.tipo === 'movimento') somar(leitura)
          else somar({ tipo: 'leitura', letra: leitura.tipo === 'letra' ? leitura.letra : null, agora })
          setVendo(
            'letra' in leitura
              ? { nome: leitura.letra, andamento: leitura.tipo === 'movimento' ? 1 : progresso(montagem, leitura.letra) }
              : null,
          )
        },
        falhar,
      )
      aoQuadroRef.current = reconhecedor.receber
      parar = () => {
        reconhecedor.parar()
        aoQuadroRef.current = null
      }
    }

    async function lerSinais() {
      const modelo = await carregarModeloDosSinais()
      if (encerrado) return
      if (!modelo) throw new Error('Ainda não há um modelo dos sinais.')
      const leitor = criarLeitorDeSinais(
        modelo,
        (leitura) => {
          setVendo(leitura.tipo === 'sinalizando' ? { nome: '', andamento: 0 } : null)
          if (leitura.tipo === 'sinalizando') acionar({ tipo: 'sinalizando' })
          else if (leitura.tipo === 'sinal') acionar({ tipo: 'leu', lido: leitura.sinal })
          else if (leitura.tipo === 'nao-reconhecido') acionar({ tipo: 'nao-reconheceu' })
        },
        falhar,
      )
      aoMomentoRef.current = leitor.receber
      parar = () => {
        leitor.parar()
        aoMomentoRef.current = null
      }
    }

    const preparar = oQue === 'letras' ? lerLetras : lerSinais
    preparar().then(() => {
      if (encerrado) return
      setErro(null)
      setPreparado(true)
    }, falhar)
    return () => {
      encerrado = true
      parar()
      setPreparado(false)
      setVendo(null)
    }
  }, [lendo, oQue, aoQuadroRef, aoMomentoRef])

  // o relógio só anda com a câmera ligada e o modelo pronto
  const andando = lendo && preparado
  useEffect(() => {
    if (!andando) return
    const relogio = setInterval(() => acionar({ tipo: 'tempo', agora: performance.now() }), 200)
    return () => clearInterval(relogio)
  }, [andando])

  function iniciar(alvos: string[]) {
    setErro(null)
    // sem o exemplo, o nome do sinal continua na tela
    if (oQue === 'sinais') carregarExemplos().then(setExemplos, () => {})
    acionar({ tipo: 'comecar', oQue, alvos })
  }

  const nomear = (alvo: string) => (oQue === 'sinais' ? escreverSinal(alvo) : alvo)

  function escolha() {
    const todos = oQue === 'letras' ? ALFABETO : (sinais ?? [])
    const lado = (qual: boolean, nome: string) => (
      <button type="button" aria-pressed={esquerda === qual} onClick={() => setEsquerda(qual)}>
        {nome}
      </button>
    )
    return (
      <>
        <h2>Pratique e veja o placar</h2>
        <p>
          O app mostra {oQue === 'letras' ? 'uma letra' : 'um sinal'} por vez e você faz para a câmera. Se não
          sair em {LIMITE_MS[oQue] / 1000} segundos, ele passa para o próximo sozinho.
        </p>
        {sinais && (
          <div className="lados" role="group" aria-label="O que praticar">
            {(['letras', 'sinais'] as const).map((qual) => (
              <button key={qual} type="button" aria-pressed={oQue === qual} onClick={() => mudarOQue(qual)}>
                {qual === 'letras' ? 'Letras' : 'Sinais'}
              </button>
            ))}
          </div>
        )}
        {oQue === 'letras' && (
          <div className="lados" role="group" aria-label="Qual mão mostrar no desenho">
            {lado(false, 'Mão direita')}
            {lado(true, 'Mão esquerda')}
          </div>
        )}
        <div className="botoes">
          <button type="button" className="principal" onClick={() => iniciar(sortear(todos, POUCOS))}>
            Começar com {POUCOS}
          </button>
          <button type="button" onClick={() => iniciar(sortear(todos))}>
            {oQue === 'letras' ? 'Fazer todas as' : 'Fazer todos os'} {todos.length}
          </button>
        </div>
        <p className="dica">O placar fica só nesta página. Ele some quando você sai, a não ser que você o copie.</p>
      </>
    )
  }

  function situacao({ fase, pausada }: Rodada, pedido: Pedido): string {
    if (fase === 'resposta') {
      if (pedido.fim === 'acertou') return deuDePrimeira(pedido) ? 'Isso! De primeira.' : 'Isso!'
      if (pedido.fim === 'pulou') return 'Pulado.'
      const lido = pedido.lidos.at(-1)
      return lido ? `O tempo acabou. O app leu ${nomear(lido)}.` : 'O tempo acabou.'
    }
    if (!ligada) return 'Ligue a câmera para continuar.'
    if (!andando) return 'Preparando o reconhecimento…'
    if (pausada) return 'Em pausa.'
    if (oQue === 'letras') return vendo ? `Lendo ${vendo.nome}. Segure.` : 'Mostre a mão para a câmera.'
    if (vendo) return 'Lendo o sinal… Pare as mãos quando terminar.'
    return pedido.semResposta ? 'Não reconhecido. Faça de novo.' : 'Faça o sinal e pare as mãos no fim.'
  }

  function jogo(atual: Rodada) {
    const pedido = atual.pedidos[atual.atual]
    const { alvo } = pedido
    const naResposta = atual.fase === 'resposta'
    const exemplo = exemplos?.[alvo]
    const resta = naResposta ? 0 : 1 - atual.ms / LIMITE_MS[oQue]
    return (
      <>
        <p className="dica">
          {atual.atual + 1} de {atual.pedidos.length}
        </p>
        <div className="pedido" data-o-que={oQue} data-fim={pedido.fim}>
          <h2>{nomear(alvo)}</h2>
          {oQue === 'letras' ? (
            <>
              <Mao letra={alvo as Letra} esquerda={esquerda} />
              <p>{SINAIS[alvo as Letra].comoFazer}</p>
            </>
          ) : (
            exemplo && <Animacao key={alvo} sinal={alvo} exemplo={exemplo} repetir={!atual.pausada && !naResposta} />
          )}
        </div>
        {erro ? (
          <p role="alert" className="ressalva">
            {erro}
          </p>
        ) : (
          <p className="estado">{situacao(atual, pedido)}</p>
        )}
        {/* o leitor de tela ouve o pedido e a resposta, e não cada leitura da câmera */}
        <p role="status" className="so-para-leitor">
          {naResposta
            ? situacao(atual, pedido)
            : `Faça ${oQue === 'letras' ? 'a letra' : 'o sinal'} ${nomear(alvo)}`}
        </p>
        <progress value={resta} aria-label="Tempo que resta" />
        <div className="botoes">
          <button type="button" aria-pressed={atual.pausada} onClick={() => acionar({ tipo: 'pausar' })}>
            {atual.pausada ? 'Continuar' : 'Pausar'}
          </button>
          <button type="button" onClick={() => acionar({ tipo: 'pular' })} aria-disabled={naResposta}>
            Pular
          </button>
          <button type="button" onClick={() => acionar({ tipo: 'encerrar' })}>
            Ver o placar
          </button>
        </div>
      </>
    )
  }

  function placar(final: Rodada) {
    const { feitos, dePrimeira } = contar(final)
    const grupos = separar(final)
    const faltaram = [...grupos.depois, ...grupos.naoSairam, ...grupos.pulados].map(({ alvo }) => alvo)
    const linha = (nome: string, pedidos: Pedido[]) =>
      pedidos.length > 0 && (
        <div>
          <dt>{nome}</dt>
          <dd>{pedidos.map((pedido) => descrever({ ...pedido, alvo: nomear(pedido.alvo), lidos: pedido.lidos.map(nomear) })).join('; ')}</dd>
        </div>
      )
    return (
      <>
        <h2>{feitos ? `${dePrimeira} de ${feitos} de primeira` : 'Nada para contar ainda'}</h2>
        <dl className="placar">
          {linha('De primeira', grupos.dePrimeira)}
          {linha('Depois de tentar mais', grupos.depois)}
          {linha('Não saíram', grupos.naoSairam)}
          {linha('Pulados', grupos.pulados)}
        </dl>
        <p className="dica">{RESSALVA}</p>
        <div className="botoes">
          {faltaram.length > 0 && (
            <button type="button" className="principal" onClick={() => iniciar(sortear(faltaram))}>
              Repetir o que faltou
            </button>
          )}
          {feitos > 0 && (
            <BotaoCopiar
              nome="Copiar o placar"
              texto={escreverPlacar(final, { data: hoje(), versao: __VERSAO__, endereco: ENDERECO })}
            />
          )}
          <button type="button" onClick={() => acionar({ tipo: 'sair' })}>
            Nova rodada
          </button>
        </div>
      </>
    )
  }

  return (
    <section className="pratica" aria-label="Praticar" ref={secaoRef} tabIndex={-1}>
      {rodada === null ? escolha() : jogando ? jogo(rodada) : placar(rodada)}
    </section>
  )
}
