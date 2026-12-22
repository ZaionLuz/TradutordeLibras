/**
 * Chama `aoContar` com 3, 2, 1… a cada segundo e depois `aoTerminar`.
 * A função devolvida cancela na hora: nenhum relógio pendente dispara depois dela.
 */
export function contagemRegressiva(
  segundos: number,
  aoContar: (resta: number) => void,
  aoTerminar: () => void,
): () => void {
  let relogio: ReturnType<typeof setTimeout> | undefined
  const passo = (resta: number) => {
    if (resta === 0) return aoTerminar()
    aoContar(resta)
    relogio = setTimeout(() => passo(resta - 1), 1000)
  }
  passo(segundos)
  return () => clearTimeout(relogio)
}
