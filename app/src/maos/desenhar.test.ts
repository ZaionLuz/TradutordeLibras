import { describe, expect, it, vi } from 'vitest'
import { desenharMaos } from './desenhar.ts'

function contextoFalso() {
  return {
    canvas: { width: 640, height: 480 },
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
  }
}

const mao = Array.from({ length: 21 }, (_, i) => ({ x: i / 20, y: 0.5, z: 0, visibility: 0 }))
const ligacoes = [{ start: 0, end: 20 }]

describe('desenharMaos', () => {
  it('converte os pontos de 0–1 para os pixels da imagem', () => {
    const contexto = contextoFalso()
    desenharMaos(contexto as unknown as CanvasRenderingContext2D, [mao], ligacoes)

    expect(contexto.moveTo).toHaveBeenCalledWith(0, 240)
    expect(contexto.lineTo).toHaveBeenCalledWith(640, 240)
    expect(contexto.arc).toHaveBeenCalledTimes(21)
  })

  it('apaga o desenho anterior quando não há mão', () => {
    const contexto = contextoFalso()
    desenharMaos(contexto as unknown as CanvasRenderingContext2D, [], ligacoes)

    expect(contexto.clearRect).toHaveBeenCalledWith(0, 0, 640, 480)
    expect(contexto.arc).not.toHaveBeenCalled()
  })
})
