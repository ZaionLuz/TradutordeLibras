import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { contagemRegressiva } from './contagem.ts'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('contagemRegressiva', () => {
  it('conta de um em um segundo e avisa no fim', () => {
    const contado: number[] = []
    const aoTerminar = vi.fn()
    contagemRegressiva(3, (resta) => contado.push(resta), aoTerminar)

    expect(contado).toEqual([3])
    vi.advanceTimersByTime(2999)
    expect(contado).toEqual([3, 2, 1])
    expect(aoTerminar).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(aoTerminar).toHaveBeenCalledOnce()
  })

  it('não faz mais nada depois de cancelada', () => {
    const aoContar = vi.fn()
    const aoTerminar = vi.fn()
    const cancelar = contagemRegressiva(3, aoContar, aoTerminar)

    vi.advanceTimersByTime(1000)
    cancelar()
    vi.advanceTimersByTime(10_000)

    expect(aoContar).toHaveBeenCalledTimes(2)
    expect(aoTerminar).not.toHaveBeenCalled()
  })
})
