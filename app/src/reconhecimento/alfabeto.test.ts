import { describe, expect, it } from 'vitest'
import { ALFABETO, quemLe } from './alfabeto.ts'

describe('quemLe', () => {
  it('conhece as 27 letras, sem repetir', () => {
    expect(new Set(ALFABETO).size).toBe(27)
  })

  it('separa o que vem do modelo, das regras e do movimento', () => {
    const doModelo = [...'ABCDEILORSUVW'] as ('A' | 'B')[]
    const por = (leitor: string) => ALFABETO.filter((letra) => quemLe(letra, doModelo) === leitor).join('')
    expect(por('modelo')).toBe('ABCDEILORSUVW')
    expect(por('regra')).toBe('FGMNPQTXY')
    expect(por('movimento')).toBe('ÇHJKZ')
    expect(por('ninguem')).toBe('')
  })

  it('um modelo que aprendeu a letra passa na frente da regra', () => {
    expect(quemLe('F', ['A', 'F'])).toBe('modelo')
  })

  it('avisa quando o modelo não aprendeu e não há regra', () => {
    expect(quemLe('C', ['A', 'B', 'nenhum'])).toBe('ninguem')
  })

  it('sem modelo, não diz que falta alguma letra', () => {
    expect(ALFABETO.filter((letra) => quemLe(letra, null) === 'ninguem')).toEqual([])
  })
})
