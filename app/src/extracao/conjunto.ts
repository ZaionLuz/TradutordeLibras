// Regras para transformar as fotos de um conjunto público em amostras de treino (docs/datasets.md).
import { dataIso, VERSAO_DO_FORMATO, VERSAO_DO_MEDIAPIPE, type Classe } from '../coleta/gravacao.ts'
import type { Quadro } from '../maos/quadro.ts'

/** Brazilian Sign Language Alphabet, com as licenças declaradas em cada lugar. */
export const FONTE = {
  nome: 'Brazilian Sign Language Alphabet',
  doi: '10.17632/k4gs3bmx5k.5',
  licenca:
    'CC BY 4.0 no Mendeley; MIT no GitHub dos autores; fotos de origem declaradas GPL 2 no Kaggle',
}

/**
 * As fotos são do alfabeto americano. Só entram as letras feitas como na Libras. M e N ficam
 * de fora: nas fotos o pulso está embaixo e os dedos descem por cima dele, mas o alfabeto da
 * Libras mostra a mão pendurada no pulso, e a normalização não corrige a rotação.
 */
export const LETRAS_COM_O_MESMO_SINAL = [
  'A', 'B', 'C', 'D', 'E', 'I', 'L', 'O', 'R', 'S', 'U', 'V', 'W',
] as const satisfies readonly Classe[]

const BLOCOS_POR_LETRA = 5

export interface Foto {
  letra: Classe
  nome: string
  /** O bloco da foto. O treino trata cada bloco como uma gravação e nunca o divide. */
  gravacao: string
}

export type AmostraDeFoto = Quadro & Pick<Foto, 'letra' | 'gravacao'>

/**
 * Blocos seguidos na numeração: se ela segue a ordem em que as fotos foram tiradas, as quase
 * iguais ficam juntas, menos nas bordas de cada bloco.
 */
export function emBlocos(letra: Classe, nomes: string[]): Foto[] {
  const numero = (nome: string) => Number(nome.match(/\d+/)?.[0])
  const emOrdem = [...nomes].sort((a, b) => numero(a) - numero(b))
  return emOrdem.map((nome, i) => {
    const bloco = Math.floor((i * BLOCOS_POR_LETRA) / emOrdem.length) + 1
    return { letra, nome, gravacao: `${letra}-${bloco}` }
  })
}

/** No lugar de pessoa e consentimento, que não existem aqui, o arquivo declara a fonte. */
export function montarArquivoDoConjunto(amostras: AmostraDeFoto[], hoje: Date) {
  return {
    formato: VERSAO_DO_FORMATO,
    fonte: FONTE,
    mediapipe: VERSAO_DO_MEDIAPIPE,
    exportadoEm: dataIso(hoje),
    amostras,
  }
}
