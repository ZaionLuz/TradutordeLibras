import { describe, expect, it } from 'vitest'
import { separarAlfabeto } from './alfabeto.ts'

describe('separarAlfabeto', () => {
  it('põe cada uma das 27 letras num grupo só, e as 7 com movimento são as da fase 2', () => {
    const { conhece, aindaNao, comMovimento } = separarAlfabeto(['A', 'B'])
    expect(new Set([...conhece, ...aindaNao, ...comMovimento]).size).toBe(27)
    expect(conhece.length + aindaNao.length + comMovimento.length).toBe(27)
    expect(comMovimento.join('')).toBe('ÇHJKXYZ')
  })

  it('separa o que o modelo aprendeu do que falta', () => {
    const { conhece, aindaNao } = separarAlfabeto(['A', 'B', 'nenhum'])
    expect(conhece).toEqual(['A', 'B'])
    expect(aindaNao).toHaveLength(18)
  })

  it('sem modelo, não diz que falta alguma letra parada', () => {
    const { conhece, aindaNao } = separarAlfabeto(null)
    expect(conhece).toHaveLength(20)
    expect(aindaNao).toEqual([])
  })
})
