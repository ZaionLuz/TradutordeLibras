import type { Quadro } from '../maos/quadro.ts'
import { medir, soOIndicador, temOsDedos, type Forma } from '../modelo/formas.ts'
import type { Letra, LetraComMovimento } from '../reconhecimento/alfabeto.ts'

/**
 * Lê Ç, H, J, K e Z, que só existem com o movimento.
 *
 * A mão de partida fica parada um instante, sai do lugar e para de novo: aí o caminho inteiro é
 * lido de uma vez. O Ç é a exceção, porque é um tremor: as idas e voltas são contadas na hora.
 *
 * As distâncias são em tamanhos de mão (do pulso à base do dedo médio) e o y cresce para baixo,
 * como na imagem. Os limites foram escolhidos com scripts/medir-movimento.mjs.
 */

/** A mão de partida precisa ficar parada este tempo. O detector demora a achar a mão que chega. */
const PARTIDA_MS = 150
/** O quanto uma mão "parada" ainda oscila. */
const OSCILACAO = 0.12
/** O ponto de partida só acompanha a mão que anda menos que isto: um movimento lento não é oscilação. */
const ESCORREGOU = 0.06
/** Daqui para a frente ela saiu do lugar. */
const SAIU = 0.25
/** O movimento termina quando a mão para por este tempo... */
const PAROU_MS = 150
/** ...e recomeça do zero se ela ficar parada por este outro, ou se demorar demais. */
const DESISTIU_MS = 600
const DURACAO_MAXIMA_MS = 3000
/** O detector pode perder a mão por alguns quadros quando ela anda depressa. */
const LACUNA_MS = 250
/** Quanto tempo a mão de partida pode sumir sem o movimento ser esquecido. */
const PERDEU_PARADA_MS = 300
const PERDEU_ANDANDO_MS = 600
/** Quanto tempo o modelo pode hesitar, vendo outra mão de partida no lugar dela. */
const HESITOU_MS = 150
/** Depois de lida, a letra fica na tela este tempo e até a mão mudar. */
const PAUSA_MS = 700
const SOLTAR_MS = 300

/** O tremor do Ç: quantas vezes a mão muda de sentido, em quanto tempo e com que tamanho. */
const TREMOR = { viradas: 4, ms: 1500, folga: 0.08 }

type Partida = 'C' | 'I' | 'indicador' | 'H ou K'
/** As letras que a mão de partida mostra parada: não contam enquanto ela se move. */
const LETRAS_DA_PARTIDA: Record<Partida, readonly Letra[]> = {
  C: ['C'],
  I: ['I'],
  indicador: ['D', 'G', 'L'],
  'H ou K': [],
}
/** O que a mão mostra, parada, antes de fazer a letra. O H e o K começam com uma mão que não é letra. */
export const COMECA_COMO: Partial<Record<Letra, readonly Letra[]>> = {
  Ç: LETRAS_DA_PARTIDA.C,
  J: LETRAS_DA_PARTIDA.I,
  Z: LETRAS_DA_PARTIDA.indicador,
}

export interface MovimentoLido {
  letra: LetraComMovimento
  /** Quando a mão de partida apareceu. */
  desde: number
  /** O que ela mostrava parada: se uma destas foi escrita depois de `desde`, era só o começo desta. */
  substitui: readonly Letra[]
}

export interface Visto {
  quadro: Quadro
  /** Os 63 números normalizados do quadro. */
  entrada: readonly number[]
  /** O que as regras disseram do quadro. */
  forma: Forma | null
  /** A última letra que o modelo leu. */
  letra: Letra | null
}

type Posicao = readonly number[]
interface Amostra {
  agora: number
  onde: Posicao
}

interface Seguindo {
  partida: Partida
  desde: number
  vistaEm: number
  /** Pixels por tamanho de mão, medidos com a mão parada. */
  escala: number
  /** A última letra que ela mostrou parada. */
  mostrou: Letra | null
  /** Onde a mão parou antes de sair. */
  ancora: Amostra | null
  saiuEm: number | null
  parou: boolean
  amostras: Amostra[]
}

function partidaDe({ entrada, forma, letra }: Visto): Partida | null {
  if (forma === 'H ou K') return forma
  // as outras formas que as regras conhecem não começam um movimento; o indicador do G, sim
  if (forma && forma !== 'G') return null
  // o modelo vem primeiro: um C de indicador quase reto não é a mão do Z
  if (letra === 'C' || letra === 'I') return letra
  if (letra === 'D') return 'indicador'
  const { dedos } = medir(entrada)
  if (temOsDedos(dedos, '0001')) return 'I'
  return soOIndicador(dedos) ? 'indicador' : null
}

/** No caminho a mão vira e o polegar some: basta o modelo ou os dedos esticados lembrarem a partida. */
function continua(partida: Partida, { entrada, letra }: Visto): boolean {
  if (letra && LETRAS_DA_PARTIDA[partida].includes(letra)) return true
  if (partida === 'C') return false
  const { dedos } = medir(entrada)
  if (partida === 'indicador') return soOIndicador(dedos)
  return temOsDedos(dedos, partida === 'I' ? '0001' : '1100')
}

/** Mede o quadro em pixels: o tamanho da mão e o que cada movimento acompanha. */
function localizar(partida: Partida, { pontos, largura, altura }: Quadro) {
  const px = (i: number) => [pontos[i][0] * largura, pontos[i][1] * altura] as const
  const [pulso, indicador, medio, minimo] = [0, 5, 9, 17].map(px)
  const palma = [medio[0] - pulso[0], medio[1] - pulso[1]]
  const escala = Math.hypot(...palma) || 1

  const onde = (): Posicao => {
    if (partida === 'I') return px(20)
    // a junta do dedo, e não a ponta: com a mão depressa a imagem borra e o detector encurta o dedo
    if (partida === 'indicador') return px(6)
    if (partida === 'H ou K') {
      // a largura da palma tem sinal: encolhe quando o punho gira e se inverte quando aparece o dorso
      const base = [indicador[0] - minimo[0], indicador[1] - minimo[1]]
      return [...pulso, (palma[0] * base[1] - palma[1] * base[0]) / escala]
    }
    // a ponta do polegar: no C ela está sempre à vista, e os dedos escondidos tremem sozinhos no detector
    return px(4)
  }
  return { escala, onde: onde() }
}

const distancia = (a: Posicao, b: Posicao) => Math.hypot(...a.map((valor, eixo) => valor - b[eixo]))

/** O começo, cada virada e o fim de um vaivém. Voltas menores que `folga` não contam. */
function extremos(valores: readonly number[], folga: number): number[] {
  const achados: number[] = []
  let [alto, baixo, sentido] = [0, 0, 0]
  valores.forEach((valor, i) => {
    if (valor > valores[alto]) alto = i
    if (valor < valores[baixo]) baixo = i
    if (sentido <= 0 && valor - valores[baixo] >= folga) {
      achados.push(baixo)
      sentido = 1
      alto = i
    } else if (sentido >= 0 && valores[alto] - valor >= folga) {
      achados.push(alto)
      sentido = -1
      baixo = i
    }
  })
  return [...achados, sentido > 0 ? alto : baixo]
}

/** Desce em pé e, embaixo, vira para um dos lados. */
function pareceJ(caminho: readonly Posicao[]): boolean {
  const [inicio, fim] = [caminho[0], caminho[caminho.length - 1]]
  const descida = Math.max(...caminho.map(([, y]) => y)) - inicio[1]
  if (descida < 0.6) return false
  const curva = caminho.slice(caminho.findIndex(([, y]) => y - inicio[1] >= 0.8 * descida))
  const haste = curva[0][0]
  const gancho = Math.max(...curva.map(([x]) => Math.abs(x - haste)))
  return (
    Math.abs(haste - inicio[0]) <= 0.6 * descida &&
    gancho >= Math.max(0.3, 0.2 * descida) &&
    Math.abs(fim[0] - haste) >= 0.6 * gancho &&
    fim[1] - inicio[1] >= 0.4 * descida
  )
}

/** Três traços de um lado para o outro, com o último abaixo do primeiro. */
function pareceZ(caminho: readonly Posicao[]): boolean {
  const cantos = extremos(caminho.map(([x]) => x), 0.3).slice(-4).map((i) => caminho[i])
  if (cantos.length < 4) return false
  const [a, b, c, d] = cantos
  const deitado = (de: Posicao, ate: Posicao) => Math.abs(ate[1] - de[1]) < Math.abs(ate[0] - de[0])
  return (c[1] + d[1] - a[1] - b[1]) / 2 >= 0.25 && deitado(a, b) && deitado(c, d)
}

function lerHouK(caminho: readonly Posicao[], forma: Forma | null): 'H' | 'K' | null {
  const [inicio, fim] = [caminho[0], caminho[caminho.length - 1]]
  const [lado, desceu, giro] = [0, 1, 2].map((eixo) => fim[eixo] - inicio[eixo])
  if (Math.abs(giro) >= 0.4 && Math.hypot(lado, desceu) <= 0.8) return 'H'
  // o K só sobe: a mão chega igual, com o polegar entre os dedos
  const subiu = -desceu >= 0.5 && Math.abs(lado) <= -0.6 * desceu && Math.abs(giro) <= 0.3
  return subiu && forma === 'H ou K' ? 'K' : null
}

function lerCaminho(
  partida: Partida,
  caminho: readonly Posicao[],
  forma: Forma | null,
): LetraComMovimento | null {
  if (partida === 'I') return pareceJ(caminho) ? 'J' : null
  if (partida === 'indicador') return pareceZ(caminho) ? 'Z' : null
  return partida === 'H ou K' ? lerHouK(caminho, forma) : null
}

export function criarLeitorDeMovimento() {
  let seguindo: Seguindo | null = null
  /** O movimento acabou de ser lido e a mão ainda está no lugar. */
  let feito: { partida: Partida; ate: number; vistaEm: number } | null = null
  let ultimaMao = 0

  /** As amostras dos últimos `ms`, ou null se a mão ainda não foi seguida por esse tempo. */
  function ultimas({ amostras }: Seguindo, ms: number, agora: number) {
    const inicio = amostras.findLastIndex((amostra) => amostra.agora <= agora - ms)
    return inicio < 0 ? null : amostras.slice(inicio)
  }

  function parada(mao: Seguindo, ms: number, agora: number, limite = OSCILACAO): boolean {
    const vistas = ultimas(mao, ms, agora)
    if (!vistas) return false
    const vao = vistas[0].onde.map((_, eixo) => {
      const valores = vistas.map(({ onde }) => onde[eixo])
      return Math.max(...valores) - Math.min(...valores)
    })
    return Math.hypot(...vao) <= limite * mao.escala
  }

  function tremeu(mao: Seguindo, agora: number): boolean {
    const vistas = mao.amostras.filter((amostra) => amostra.agora >= agora - TREMOR.ms)
    return [0, 1].some((eixo) => {
      const vaivem = extremos(vistas.map(({ onde }) => onde[eixo]), TREMOR.folga * mao.escala)
      return vaivem.length - 2 >= TREMOR.viradas
    })
  }

  function concluir(letra: LetraComMovimento, mao: Seguindo, agora: number): MovimentoLido {
    const { partida, desde, mostrou } = mao
    feito = { partida, ate: agora + PAUSA_MS, vistaEm: agora }
    seguindo = null
    // o L tem o polegar aberto: quem passa dele para a mão do Z já fez outra letra, como em "Elza"
    const substitui = LETRAS_DA_PARTIDA[partida].filter((outra) => (outra === 'L') === (mostrou === 'L'))
    return { letra, desde, substitui }
  }

  return {
    /** Recebe todos os quadros, com ou sem mão, e devolve a letra quando o movimento termina. */
    ver(visto: Visto | null, agora: number): MovimentoLido | null {
      const partida = visto && partidaDe(visto)
      if (feito) {
        if (partida === feito.partida) feito.vistaEm = agora
        if (agora >= feito.ate && agora - feito.vistaEm > SOLTAR_MS) feito = null
        return null
      }
      if (!visto) {
        if (agora - ultimaMao > LACUNA_MS) seguindo = null
        return null
      }
      ultimaMao = agora

      const andando = seguindo?.saiuEm != null
      if (seguindo) {
        const outra = !andando && partida !== null && partida !== seguindo.partida
        if (!outra && continua(seguindo.partida, visto)) seguindo.vistaEm = agora
        const tolera = andando ? PERDEU_ANDANDO_MS : outra ? HESITOU_MS : PERDEU_PARADA_MS
        if (agora - seguindo.vistaEm > tolera) seguindo = null
      }
      if (!seguindo) {
        if (!partida) return null
        const { escala } = localizar(partida, visto.quadro)
        seguindo = {
          partida, escala, mostrou: null, desde: agora, vistaEm: agora,
          ancora: null, saiuEm: null, parou: false, amostras: [],
        }
      }

      const mao = seguindo
      const { escala, onde } = localizar(mao.partida, visto.quadro)
      const atual = { agora, onde }
      const inicio = Math.min(mao.ancora?.agora ?? agora, agora - TREMOR.ms)
      mao.amostras = [...mao.amostras.filter((amostra) => amostra.agora >= inicio), atual]

      if (mao.partida === 'C' && mao.ancora && tremeu(mao, agora)) return concluir('Ç', mao, agora)

      const noLugar = !mao.ancora
        ? parada(mao, PARTIDA_MS, agora)
        : mao.saiuEm === null
          ? parada(mao, PARTIDA_MS, agora, ESCORREGOU)
          : parada(mao, DESISTIU_MS, agora)
      if (noLugar && mao.vistaEm === agora) {
        const mostrou = (visto.forma === 'G' ? visto.forma : visto.letra) ?? mao.mostrou
        Object.assign(mao, { escala, mostrou, ancora: atual, saiuEm: null, parou: false })
        return null
      }
      if (!mao.ancora) return null
      if (mao.saiuEm === null) {
        if (distancia(onde, mao.ancora.onde) > SAIU * mao.escala) mao.saiuEm = agora
        return null
      }
      if (agora - mao.saiuEm > DURACAO_MAXIMA_MS) {
        seguindo = null
        return null
      }
      mao.parou = parada(mao, PAROU_MS, agora)
      if (!mao.parou || mao.vistaEm !== agora) return null
      const { ancora } = mao
      const caminho = mao.amostras
        .filter((amostra) => amostra.agora >= ancora.agora)
        .map((amostra) => amostra.onde.map((valor, eixo) => (valor - ancora.onde[eixo]) / mao.escala))
      const letra = lerCaminho(mao.partida, caminho, visto.forma)
      return letra && concluir(letra, mao, agora)
    },

    /** Verdadeiro quando a leitura parada (null: não reconhecida ou sem mão) não deve contar. */
    segura(letra: Letra | null): boolean {
      if (feito) return true
      if (!seguindo || seguindo.saiuEm === null || seguindo.parou) return false
      return letra === null || LETRAS_DA_PARTIDA[seguindo.partida].includes(letra)
    },
  }
}
