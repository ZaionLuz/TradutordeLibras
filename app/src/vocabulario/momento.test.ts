import type { HandLandmarkerResult } from '@mediapipe/tasks-vision'
import { expect, test } from 'vitest'
import { momentoDoResultado } from './momento.ts'

const resultado = (...maos: [lado: string, certeza: number, x: number][]) =>
  ({
    landmarks: maos.map(([, , x]) => Array.from({ length: 21 }, () => ({ x, y: 0.5, z: 0 }))),
    handedness: maos.map(([categoryName, score]) => [{ categoryName, score }]),
  }) as unknown as HandLandmarkerResult

const lados = (r: HandLandmarkerResult) => momentoDoResultado(r, 640, 480, 2).maos.map((m) => m && m[0][0])

test('separa as mãos e deixa x e y na mesma escala', () => {
  expect(momentoDoResultado(resultado(), 640, 480, 2)).toEqual({ tempo: 2, maos: [null, null] })
  expect(lados(resultado(['Right', 0.9, 0.3]))).toEqual([null, 0.4])
  expect(lados(resultado(['Right', 0.9, 0.3], ['Left', 0.9, 0.6]))).toEqual([0.8, 0.4])
})

test('duas mãos do mesmo lado: a menos certa fica com o outro', () => {
  expect(lados(resultado(['Right', 0.6, 0.6], ['Right', 0.9, 0.3]))).toEqual([0.8, 0.4])
})
