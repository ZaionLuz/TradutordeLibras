import { describe, expect, test } from 'vitest'
import type { Ponto } from '../maos/quadro.ts'
import { naPosicao } from '../sinais/desenho.ts'
import { SINAIS, type PontoDaPose } from '../sinais/sinais.ts'
import { lerForma } from './formas.ts'
import { normalizar } from './normalizar.ts'

type Letra = keyof typeof SINAIS

/** O desenho é a imagem do espelho, com o y para cima; a câmera vê o contrário. */
function vista(pontos: readonly PontoDaPose[], graus = 0, mao: 'direita' | 'esquerda' = 'direita') {
  const angulo = (graus * Math.PI) / 180
  const [seno, cosseno] = [Math.sin(angulo), Math.cos(angulo)]
  const lado = mao === 'direita' ? 1 : -1
  const naCamera = pontos.map(([x, y]): Ponto => {
    const [cx, cy] = [-x, -y]
    return [lado * (cx * cosseno - cy * seno), cx * seno + cy * cosseno, 0]
  })
  return normalizar({ pontos: naCamera, largura: 1, altura: 1, mao })
}

const ler = (letra: Letra, graus = 0, mao: 'direita' | 'esquerda' = 'direita') =>
  lerForma(vista(naPosicao(SINAIS[letra]), graus, mao))

const NOVAS = ['F', 'G', 'M', 'N', 'P', 'Q', 'T', 'X', 'Y'] as const
const DO_MODELO = ['A', 'B', 'C', 'D', 'E', 'I', 'L', 'O', 'R', 'S', 'U', 'V', 'W'] as const

describe('lerForma', () => {
  test.each(NOVAS)('lê o desenho do guia: %s', (letra) => {
    expect(ler(letra)).toBe(letra)
  })

  test.each(NOVAS)('aceita a mão um pouco inclinada e a mão esquerda: %s', (letra) => {
    for (const graus of [-15, 15]) {
      expect(ler(letra, graus)).toBe(letra)
      expect(ler(letra, graus, 'esquerda')).toBe(letra)
    }
  })

  test('H e K têm a mesma mão: só o movimento separa', () => {
    expect(ler('H')).toBe('H ou K')
    expect(ler('K')).toBe('H ou K')
  })

  test.each(DO_MODELO)('não se mete nas letras que o modelo conhece: %s', (letra) => {
    expect(ler(letra)).toBeNull()
  })

  test('sem o movimento, Ç, J e Z são só a mão de outra letra', () => {
    expect(ler('Ç')).toBeNull()
    expect(ler('J')).toBeNull()
    expect(ler('Z')).toBeNull()
  })

  test('a mão aberta não é letra', () => {
    const aberta = SINAIS.B.pontos.map((ponto, i) => (i >= 2 && i <= 4 ? SINAIS.L.pontos[i] : ponto))
    expect(lerForma(vista(aberta))).toBe('nenhum')
  })

  test('a mão deitada ou pendurada numa forma desconhecida não é letra', () => {
    const { pontos } = SINAIS.B
    expect(lerForma(vista(naPosicao({ pontos, posicao: 'pendurada' })))).toBe('nenhum')
    expect(lerForma(vista(naPosicao({ pontos, posicao: 'deitada' })))).toBe('nenhum')
  })
})
