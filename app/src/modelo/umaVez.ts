/**
 * Guarda o resultado de `buscar` para não baixar a mesma coisa duas vezes.
 * Se falhar, esquece: a próxima chamada tenta de novo.
 */
export function umaVez<T>(buscar: () => Promise<T>): () => Promise<T> {
  let andamento: Promise<T> | undefined
  return () =>
    (andamento ??= buscar().catch((erro) => {
      andamento = undefined
      throw erro
    }))
}
