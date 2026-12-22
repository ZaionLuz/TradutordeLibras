import type { HandLandmarkerResult } from '@mediapipe/tasks-vision'

export type Lado = 'direita' | 'esquerda'
export type Ponto = [number, number, number]

/** Os pontos de uma mão num quadro da câmera. Nenhum pixel da imagem é guardado. */
export interface Quadro {
  largura: number
  altura: number
  mao: Lado
  confiancaDaMao: number
  /** x e y vão de 0 a 1 (fração da largura e da altura); z é a profundidade relativa ao pulso. */
  pontos: Ponto[]
  /** Os mesmos pontos em metros, com origem no centro da mão. */
  pontosMundo: Ponto[]
}

const arredondar = (numero: number) => Math.round(numero * 1e6) / 1e6

const emTriplas = (pontos: { x: number; y: number; z: number }[]): Ponto[] =>
  pontos.map(({ x, y, z }) => [arredondar(x), arredondar(y), arredondar(z)])

export function quadroDoResultado(
  resultado: HandLandmarkerResult,
  largura: number,
  altura: number,
): Quadro | null {
  const pontos = resultado.landmarks[0]
  const pontosMundo = resultado.worldLandmarks[0]
  const lado = resultado.handedness[0]?.[0]
  if (!pontos || !pontosMundo || !lado) return null

  return {
    largura,
    altura,
    // o detector recebe a imagem sem espelhar, então o lado é o da pessoa
    mao: lado.categoryName === 'Left' ? 'esquerda' : 'direita',
    confiancaDaMao: arredondar(lado.score),
    pontos: emTriplas(pontos),
    pontosMundo: emTriplas(pontosMundo),
  }
}
