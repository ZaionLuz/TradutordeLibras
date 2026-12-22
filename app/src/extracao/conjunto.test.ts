import { describe, expect, it } from 'vitest'
import exemplo from '../../../fixtures/exemplo-de-conjunto.json' with { type: 'json' }
import {
  emBlocos,
  LETRAS_COM_O_MESMO_SINAL,
  montarArquivoDoConjunto,
  type AmostraDeFoto,
} from './conjunto.ts'

describe('fotos de um conjunto público', () => {
  it('ordena pelo número do arquivo e divide cada letra em 5 blocos seguidos', () => {
    const fotos = emBlocos('A', ['A10.jpg', 'A2.jpg', 'A1.jpg', 'A9.jpg', 'A3.jpg', 'A4.jpg', 'A5.jpg', 'A8.jpg', 'A6.jpg', 'A7.jpg'])

    expect(fotos.map((foto) => foto.nome)).toEqual(
      Array.from({ length: 10 }, (_, i) => `A${i + 1}.jpg`),
    )
    expect(fotos.map((foto) => foto.gravacao)).toEqual(
      ['A-1', 'A-1', 'A-2', 'A-2', 'A-3', 'A-3', 'A-4', 'A-4', 'A-5', 'A-5'],
    )
  })

  it('com menos fotos que blocos, cada uma fica no seu', () => {
    const blocos = emBlocos('B', ['B2.jpg', 'B1.jpg']).map((foto) => foto.gravacao)

    expect(new Set(blocos).size).toBe(2)
  })

  // nas fotos de M e N o pulso fica embaixo; no alfabeto da Libras, a mão pende do pulso
  it('deixa de fora as letras que nas fotos não são feitas como na Libras', () => {
    expect(LETRAS_COM_O_MESMO_SINAL).not.toContain('M')
    expect(LETRAS_COM_O_MESMO_SINAL).not.toContain('N')
  })

  // o treino em Python lê este mesmo arquivo (treino/testes/test_dados.py)
  it('o arquivo gerado declara a fonte e é igual ao exemplo', () => {
    const amostras = exemplo.amostras as AmostraDeFoto[]

    expect(montarArquivoDoConjunto(amostras, new Date(2026, 11, 22))).toEqual(exemplo)
  })
})
