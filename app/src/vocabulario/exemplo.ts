/** Gravado por treino/exemplos_de_sinais.py: centésimos da largura dos ombros, a partir do meio deles. */
export interface Exemplo {
  fps: number
  ombros: [number, number][]
  /** x, y e raio. */
  cabeca: [number, number, number]
  /** Por quadro, a mão esquerda e a direita da pessoa, com os 21 pontos em sequência (x, y). */
  quadros: [number[] | null, number[] | null][]
}

/** O retângulo que contém tudo o que aparece no exemplo, com uma folga: x, y, largura e altura. */
export function enquadrar({ ombros, cabeca: [cx, cy, raio], quadros }: Exemplo) {
  const numeros = quadros.flatMap((maos) => maos.flatMap((mao) => mao ?? []))
  const eixo = (e: 0 | 1, extras: number[]) => {
    const valores = [...numeros.filter((_, i) => i % 2 === e), ...ombros.map((p) => p[e]), ...extras]
    const menor = valores.reduce((a, b) => Math.min(a, b))
    return [menor - 12, valores.reduce((a, b) => Math.max(a, b)) - menor + 24]
  }
  const [x, largura] = eixo(0, [cx - raio, cx + raio])
  const [y, altura] = eixo(1, [cy - raio * 1.35])
  return { x, y, largura, altura }
}
