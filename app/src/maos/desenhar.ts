import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

type Ligacao = { start: number; end: number }

/** Desenha as linhas e os pontos da mão. O MediaPipe devolve x e y de 0 a 1. */
export function desenharMaos(
  contexto: CanvasRenderingContext2D,
  maos: NormalizedLandmark[][],
  ligacoes: readonly Ligacao[],
) {
  const { width, height } = contexto.canvas
  contexto.clearRect(0, 0, width, height)

  for (const pontos of maos) {
    contexto.lineWidth = 4
    contexto.strokeStyle = '#fff'
    contexto.beginPath()
    for (const { start, end } of ligacoes) {
      contexto.moveTo(pontos[start].x * width, pontos[start].y * height)
      contexto.lineTo(pontos[end].x * width, pontos[end].y * height)
    }
    contexto.stroke()

    // amarelo com contorno preto: visível sobre pele e sobre fundo claro ou escuro
    contexto.lineWidth = 2
    contexto.strokeStyle = '#000'
    contexto.fillStyle = '#ffd400'
    for (const ponto of pontos) {
      contexto.beginPath()
      contexto.arc(ponto.x * width, ponto.y * height, 5, 0, 2 * Math.PI)
      contexto.fill()
      contexto.stroke()
    }
  }
}
