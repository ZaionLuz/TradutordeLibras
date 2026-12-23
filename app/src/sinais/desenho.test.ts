import { describe, expect, test } from 'vitest'
import { ALFABETO } from '../reconhecimento/alfabeto.ts'
import { desenhar, naPosicao } from './desenho.ts'
import { SINAIS } from './sinais.ts'

describe('sinais desenhados', () => {
  test('só Ç, H, J, K, X e Z mostram um movimento', () => {
    expect(ALFABETO.filter((letra) => SINAIS[letra].movimento).join('')).toBe('ÇHJKXZ')
  })

  test.each(ALFABETO)('%s tem os 21 pontos e o polegar do lado certo', (letra) => {
    const { pontos } = SINAIS[letra]
    expect(pontos).toHaveLength(21)
    // mão direita no espelho: o polegar (ponto 2) fica à esquerda da base do mindinho (ponto 17)
    expect(pontos[2][0]).toBeLessThan(pontos[17][0])
  })
})

describe('desenhar', () => {
  test.each(ALFABETO)('%s cabe na caixa do desenho, com a seta', (letra) => {
    const { caixa } = desenhar(SINAIS[letra])
    const seta = SINAIS[letra].movimento?.tracos.flat() ?? []
    for (const [x, y] of [...naPosicao(SINAIS[letra]), ...seta]) {
      expect(x).toBeGreaterThan(caixa.x)
      expect(x).toBeLessThan(caixa.x + caixa.largura)
      // no SVG o y cresce para baixo
      expect(-y).toBeGreaterThan(caixa.y)
      expect(-y).toBeLessThan(caixa.y + caixa.altura)
    }
  })

  test('todas as letras têm a mesma altura e a mesma linha de base, como numa fonte', () => {
    const caixas = ALFABETO.map((letra) => desenhar(SINAIS[letra]).caixa)
    expect(new Set(caixas.map(({ y, altura }) => `${y} ${altura}`)).size).toBe(1)
  })

  test('pendura a mão com os dedos para baixo e deita a mão com o indicador em cima', () => {
    const [pulsoDoM, dedoDoM] = [0, 12].map((i) => naPosicao(SINAIS.M)[i])
    expect(dedoDoM[1]).toBeLessThan(pulsoDoM[1])
    const [indicador, medio] = [8, 12].map((i) => naPosicao(SINAIS.P)[i])
    expect(indicador[1]).toBeGreaterThan(medio[1])
  })

  test('desenha os dedos na ordem do sinal, do mais longe ao mais perto', () => {
    const { dedos } = desenhar(SINAIS.C)
    expect(dedos.map(({ nome }) => nome)).toEqual(['indicador', 'minimo', 'polegar'])
  })
})
