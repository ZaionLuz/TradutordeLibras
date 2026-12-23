import { lerForma } from '../modelo/formas.ts'
import { normalizar } from '../modelo/normalizar.ts'
import type { Ponto, Quadro } from '../maos/quadro.ts'
import type { Letra } from '../reconhecimento/alfabeto.ts'
import { naPosicao } from '../sinais/desenho.ts'
import { SINAIS } from '../sinais/sinais.ts'
import { criarLeitorDeMovimento, type MovimentoLido } from './movimento.ts'

type Vetor = readonly [x: number, y: number]

/** O que o modelo lê na mão destas letras, sem o movimento. */
const PARADAS: Partial<Record<Letra, Letra>> = { Ç: 'C', J: 'I', Z: 'D' }

/** Só para testes: uma câmera que filma os desenhos do guia. As distâncias são em tamanhos de mão. */
export interface Cena {
  letra: Letra
  ms: number
  /** Para onde a mão foi, com `t` de 0 a 1. O x cresce para a direita e o y para cima, como no guia. */
  andar?: (t: number) => Vetor
  /** O giro do punho, em graus: 0 mostra a palma e 180 mostra o dorso. */
  girar?: (t: number) => number
  semMao?: boolean
  /** O que o modelo leu em cada quadro, se não for a letra do desenho. */
  lida?: (quadro: number) => Letra | null
  /** Com a mão depressa, a imagem borra e o detector encurta o indicador em alguns quadros. */
  borrada?: boolean
  /** Os dedos de trás ficam escondidos, e o detector os põe num lugar diferente a cada quadro. */
  escondidos?: boolean
}

export interface Camera {
  fps?: number
  esquerda?: boolean
  /** Pixels por tamanho de mão. */
  tamanho?: number
  /** O tremido dos pontos do detector, em tamanhos de mão. */
  ruido?: number
}

/** Sorteio repetível: o mesmo teste dá sempre o mesmo resultado. */
export function sorteio(semente: number) {
  let s = semente
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

/** Percorre os traços em velocidade constante. */
export function seguir(traco: readonly Vetor[]) {
  const trechos = traco.slice(1).map((p, i) => Math.hypot(p[0] - traco[i][0], p[1] - traco[i][1]))
  const total = trechos.reduce((soma, trecho) => soma + trecho, 0)
  return (t: number): Vetor => {
    let falta = t * total
    let i = 0
    while (i < trechos.length - 1 && falta > trechos[i]) falta -= trechos[i++]
    const parte = Math.min(1, falta / trechos[i])
    const [de, ate] = [traco[i], traco[i + 1]]
    const onde = (eixo: 0 | 1) => de[eixo] + (ate[eixo] - de[eixo]) * parte - traco[0][eixo]
    return [onde(0), onde(1)]
  }
}

/** Filma as cenas em sequência; cada uma começa onde a anterior terminou. */
export function filmar(cenas: readonly Cena[], { fps = 30, esquerda = false, tamanho = 80, ruido = 0 }: Camera = {}) {
  const leitor = criarLeitorDeMovimento()
  const sortear = sorteio(7)
  const lidos: MovimentoLido[] = []
  let agora = 0
  let de: Vetor = [0, 0]
  for (const { letra, ms, andar = () => [0, 0], girar = () => 0, semMao, borrada, escondidos, lida } of cenas) {
    const quadros = Math.max(1, Math.round((ms * fps) / 1000))
    for (let i = 1; i <= quadros; i++) {
      agora += 1000 / fps
      const [dx, dy] = andar(i / quadros)
      const lado = Math.cos((girar(i / quadros) * Math.PI) / 180) * (esquerda ? -1 : 1)
      const tremer = () => (sortear() + sortear() - 1) * ruido
      const pontos = naPosicao(SINAIS[letra]).map(([x, y]): Ponto => [
        0.5 - ((x * lado + de[0] + dx + tremer()) * tamanho) / 640,
        0.6 - ((y + de[1] + dy + tremer()) * tamanho) / 480,
        0,
      ])
      if (borrada && sortear() < 0.5) pontos[8] = pontos[7] = pontos[6]
      const pulo = ((i % 2 ? 0.09 : -0.09) * tamanho) / 640
      if (escondidos) for (let p = 9; p <= 20; p++) pontos[p] = [pontos[p][0] + pulo, pontos[p][1], 0]
      const quadro: Quadro = {
        largura: 640,
        altura: 480,
        mao: esquerda ? 'esquerda' : 'direita',
        confiancaDaMao: 1,
        pontos,
        pontosMundo: pontos,
      }
      const entrada = semMao ? null : normalizar(quadro)
      const lido = leitor.ver(
        entrada && { quadro, entrada, forma: lerForma(entrada), letra: lida ? lida(i) : (PARADAS[letra] ?? letra) },
        agora,
      )
      if (lido) lidos.push(lido)
    }
    const [dx, dy] = andar(1)
    de = [de[0] + dx, de[1] + dy]
  }
  return { letras: lidos.map(({ letra }) => letra).join(''), lidos, leitor, agora }
}
