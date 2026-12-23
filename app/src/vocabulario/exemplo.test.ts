import { expect, test } from 'vitest'
import { enquadrar, type Exemplo } from './exemplo.ts'

test('o enquadramento contém a cabeça, os ombros e as mãos, com folga', () => {
  const exemplo: Exemplo = {
    fps: 15,
    ombros: [[50, 0], [-50, 0]],
    cabeca: [0, -80, 20],
    quadros: [[null, [-90, 60, -70, 10]], [null, null]],
  }
  expect(enquadrar(exemplo)).toEqual({ x: -102, y: -119, largura: 164, altura: 191 })
})
