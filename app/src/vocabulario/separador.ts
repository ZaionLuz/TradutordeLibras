import { medirPalma, velocidade, VELOCIDADE, type Mao, type Momento } from './trecho.ts'

/**
 * As mãos paradas por este tempo encerram o sinal. Em 98,5% das gravações do treino, a maior pausa
 * dentro de um sinal é menor que isto.
 */
export const PAUSA_S = 0.7
/** Quanto guardar de antes do primeiro movimento. */
const ANTES_S = 0.5
/** O sinal mais longo do treino tem 4,2 s: passou disto, não é um sinal isolado. */
export const MAXIMO_S = 5

export type Separacao =
  | { tipo: 'parado' }
  | { tipo: 'sinalizando' }
  /** Terminou: estes são os momentos do sinal. */
  | { tipo: 'sinal'; momentos: Momento[] }
  | { tipo: 'longo' }

/** Acha onde cada sinal começa e termina, quadro a quadro. */
export function criarSeparador() {
  let momentos: Momento[] = []
  let ultimas: ({ tempo: number; mao: Mao } | null)[] = [null, null]
  let comecou: number | null = null
  let mexeuEm = 0
  let descartando = false

  const recomecar = () => {
    momentos = []
    comecou = null
    descartando = false
  }

  return {
    ver(momento: Momento): Separacao {
      const { tempo, maos } = momento
      momentos.push(momento)
      const palma = medirPalma(momentos)
      maos.forEach((mao, m) => {
        const antes = ultimas[m]
        if (mao && antes && palma && tempo > antes.tempo && tempo - antes.tempo < PAUSA_S) {
          if (velocidade(antes.mao, mao, tempo - antes.tempo, palma) > VELOCIDADE) {
            comecou ??= antes.tempo
            mexeuEm = tempo
          }
        }
        if (mao) ultimas[m] = { tempo, mao }
      })

      if (comecou === null) {
        momentos = momentos.filter((m) => m.tempo >= tempo - ANTES_S)
        return { tipo: 'parado' }
      }
      const acabou = tempo - mexeuEm >= PAUSA_S
      if (descartando) {
        if (acabou) recomecar()
        return { tipo: acabou ? 'parado' : 'longo' }
      }
      if (acabou) {
        const prontos = momentos
        recomecar()
        return { tipo: 'sinal', momentos: prontos }
      }
      if (tempo - comecou > MAXIMO_S) {
        descartando = true
        momentos = []
        return { tipo: 'longo' }
      }
      return { tipo: 'sinalizando' }
    },
  }
}
