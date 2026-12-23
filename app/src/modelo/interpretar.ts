import { SEM_SINAL, type Classe } from '../coleta/gravacao.ts'
import type { MovimentoLido } from '../movimento/movimento.ts'
import type { Letra } from '../reconhecimento/alfabeto.ts'

/** O que mostrar na tela para um quadro. */
export type Leitura =
  | { tipo: 'sem-mao' }
  | { tipo: 'nenhum' }
  | { tipo: 'nao-reconhecido' }
  /** A mão de H e K, que só vira letra com o movimento. */
  | { tipo: 'falta-movimento' }
  /** `confianca` é null quando a letra foi lida por uma regra: só o modelo sabe dizer quanto confia. */
  | { tipo: 'letra'; letra: Letra; confianca: number | null }
  /** Entregue uma vez, quando o movimento termina. */
  | ({ tipo: 'movimento' } & MovimentoLido)

/** Com confiança baixa, não diz qual era o palpite. */
export function interpretar(
  probabilidades: ArrayLike<number>,
  classes: readonly Classe[],
  limiar: number,
): Leitura {
  let melhor = 0
  for (let i = 1; i < classes.length; i++) {
    if (probabilidades[i] > probabilidades[melhor]) melhor = i
  }
  const confianca = probabilidades[melhor]
  if (!(confianca >= limiar)) return { tipo: 'nao-reconhecido' }
  const classe = classes[melhor]
  return classe === SEM_SINAL ? { tipo: 'nenhum' } : { tipo: 'letra', letra: classe, confianca }
}
