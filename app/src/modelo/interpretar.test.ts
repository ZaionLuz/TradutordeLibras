import { describe, expect, it } from 'vitest'
import { interpretar } from './interpretar.ts'

const classes = ['A', 'B', 'nenhum'] as const

describe('interpretar', () => {
  it('mostra a letra e a confiança', () => {
    expect(interpretar([0.05, 0.9, 0.05], classes, 0.8)).toEqual({
      tipo: 'letra',
      letra: 'B',
      confianca: 0.9,
    })
  })

  it('aceita a confiança igual ao limiar, como no treino', () => {
    expect(interpretar([0.8, 0.1, 0.1], classes, 0.8)).toMatchObject({ tipo: 'letra', letra: 'A' })
  })

  it('não mostra o palpite quando a confiança é baixa', () => {
    expect(interpretar([0.79, 0.11, 0.1], classes, 0.8)).toEqual({ tipo: 'nao-reconhecido' })
  })

  it('separa "nenhum sinal" de uma letra', () => {
    expect(interpretar([0.02, 0.03, 0.95], classes, 0.8)).toEqual({ tipo: 'nenhum' })
  })

  it('não afirma "nenhum sinal" com confiança baixa', () => {
    expect(interpretar([0.3, 0.2, 0.5], classes, 0.8)).toEqual({ tipo: 'nao-reconhecido' })
  })
})
