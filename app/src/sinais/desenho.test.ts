import { describe, expect, test } from 'vitest'
import { LETRAS } from '../coleta/gravacao.ts'
import { desenhar } from './desenho.ts'
import { LETRAS_DESENHADAS, SINAIS, temDesenho } from './sinais.ts'

describe('sinais desenhados', () => {
  test('são letras sem movimento, as únicas da versão 1', () => {
    expect(LETRAS).toEqual(expect.arrayContaining(LETRAS_DESENHADAS))
    expect(temDesenho('A')).toBe(true)
    expect(temDesenho('J')).toBe(false)
  })

  test.each(LETRAS_DESENHADAS)('%s tem os 21 pontos e o polegar do lado certo', (letra) => {
    const { pontos } = SINAIS[letra]
    expect(pontos).toHaveLength(21)
    // mão direita no espelho: o polegar (ponto 2) fica à esquerda da base do mindinho (ponto 17)
    expect(pontos[2][0]).toBeLessThan(pontos[17][0])
  })
})

describe('desenhar', () => {
  test.each(LETRAS_DESENHADAS)('%s cabe na caixa do desenho', (letra) => {
    const { caixa } = desenhar(SINAIS[letra])
    for (const [x, y] of SINAIS[letra].pontos) {
      expect(x).toBeGreaterThan(caixa.x)
      expect(x).toBeLessThan(caixa.x + caixa.largura)
      // no SVG o y cresce para baixo
      expect(-y).toBeGreaterThan(caixa.y)
      expect(-y).toBeLessThan(caixa.y + caixa.altura)
    }
  })

  test('todas as letras têm a mesma altura e a mesma linha de base, como numa fonte', () => {
    const caixas = LETRAS_DESENHADAS.map((letra) => desenhar(SINAIS[letra]).caixa)
    expect(new Set(caixas.map(({ y, altura }) => `${y} ${altura}`)).size).toBe(1)
  })

  test('desenha os dedos na ordem do sinal, do mais longe ao mais perto', () => {
    const { dedos } = desenhar(SINAIS.C)
    expect(dedos.map(({ nome }) => nome)).toEqual(['indicador', 'minimo', 'polegar'])
  })
})
