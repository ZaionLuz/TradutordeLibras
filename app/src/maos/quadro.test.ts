import type { HandLandmarkerResult } from '@mediapipe/tasks-vision'
import { describe, expect, it } from 'vitest'
import { quadroDoResultado } from './quadro.ts'

const pontos = Array.from({ length: 21 }, (_, i) => ({ x: 0.123456789, y: i / 20, z: -0.5, visibility: 0 }))

function resultado(lado: string | null) {
  const maos = lado ? [pontos] : []
  const categorias = lado ? [[{ categoryName: lado, score: 0.987654321, index: 0, displayName: '' }]] : []
  return {
    landmarks: maos,
    worldLandmarks: maos,
    handedness: categorias,
    handednesses: categorias,
  } as HandLandmarkerResult
}

describe('quadroDoResultado', () => {
  it('não devolve nada quando não há mão', () => {
    expect(quadroDoResultado(resultado(null), 640, 480)).toBeNull()
  })

  it('guarda os 21 pontos arredondados, o tamanho da imagem e o lado da mão', () => {
    const quadro = quadroDoResultado(resultado('Left'), 640, 480)!

    expect(quadro).toMatchObject({ largura: 640, altura: 480, mao: 'esquerda', confiancaDaMao: 0.987654 })
    expect(quadro.pontos).toHaveLength(21)
    expect(quadro.pontos[0]).toEqual([0.123457, 0, -0.5])
    expect(quadro.pontosMundo).toHaveLength(21)
  })

  it('traduz Right para direita', () => {
    expect(quadroDoResultado(resultado('Right'), 640, 480)!.mao).toBe('direita')
  })
})
