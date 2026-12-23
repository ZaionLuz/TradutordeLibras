/** Quais pontos da mão são ligados por uma linha (os mesmos pares do MediaPipe). */
export const LIGACOES: readonly { start: number; end: number }[] = [
  [0, 1], [1, 2], [2, 3], [3, 4], // polegar
  [0, 5], [5, 6], [6, 7], [7, 8], // indicador
  [5, 9], [9, 10], [10, 11], [11, 12], // médio
  [9, 13], [13, 14], [14, 15], [15, 16], // anelar
  [13, 17], [17, 18], [18, 19], [19, 20], // mindinho
  [0, 17],
].map(([start, end]) => ({ start, end }))
