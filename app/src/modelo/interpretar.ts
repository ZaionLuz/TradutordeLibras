import { SEM_SINAL, type Classe } from '../coleta/gravacao.ts'

/** O que mostrar na tela para um quadro. */
export type Leitura =
  | { tipo: 'sem-mao' }
  | { tipo: 'nenhum' }
  | { tipo: 'nao-reconhecido' }
  | { tipo: 'letra'; letra: Classe; confianca: number }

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
  if (classes[melhor] === SEM_SINAL) return { tipo: 'nenhum' }
  return { tipo: 'letra', letra: classes[melhor], confianca }
}
