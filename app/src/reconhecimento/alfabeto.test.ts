import { describe, expect, it } from 'vitest'
import { ALFABETO, estadoDaLetra } from './alfabeto.ts'

describe('quadro do alfabeto', () => {
  it('tem as 27 letras, e as 7 com movimento são as da fase 2', () => {
    expect(ALFABETO).toHaveLength(27)
    const comMovimento = ALFABETO.filter((l) => estadoDaLetra(l, null, null) === 'movimento')
    expect(comMovimento.join('')).toBe('ÇHJKXYZ')
  })

  it('acende a letra reconhecida', () => {
    expect(estadoDaLetra('B', 'B', ['A', 'B'])).toBe('atual')
    expect(estadoDaLetra('A', 'B', ['A', 'B'])).toBe('normal')
  })

  it('apaga o que o modelo não aprendeu', () => {
    expect(estadoDaLetra('C', null, ['A', 'B'])).toBe('desconhecida')
  })

  it('sem modelo, não apaga nenhuma letra parada', () => {
    expect(estadoDaLetra('C', null, null)).toBe('normal')
  })
})
