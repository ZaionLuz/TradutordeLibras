import { describe, expect, it } from 'vitest'
import fixtures from '../../../fixtures/normalizacao.json' with { type: 'json' }
import type { Lado, Ponto } from '../maos/quadro.ts'
import { normalizar, VERSAO_DA_NORMALIZACAO } from './normalizar.ts'

describe('normalizar (mesmos casos do Python)', () => {
  it('usa a mesma versão dos casos', () => {
    expect(VERSAO_DA_NORMALIZACAO).toBe(fixtures.versao)
  })

  it.each(fixtures.casos)('$nome', (caso) => {
    const resultado = normalizar({
      largura: caso.largura,
      altura: caso.altura,
      mao: caso.mao as Lado,
      pontos: caso.pontos as Ponto[],
    })

    expect(resultado).toHaveLength(63)
    resultado.forEach((valor, i) => expect(valor).toBeCloseTo(caso.esperado[i], 9))
  })

  it('não divide por zero quando todos os pontos coincidem', () => {
    const pontos = Array.from({ length: 21 }, (): Ponto => [0.5, 0.5, 0])
    const resultado = normalizar({ largura: 640, altura: 480, mao: 'direita', pontos })

    expect(resultado.every((valor) => valor === 0)).toBe(true)
  })
})
