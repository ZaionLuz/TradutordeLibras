import { HandLandmarker } from '@mediapipe/tasks-vision'
import { expect, it } from 'vitest'
import { LIGACOES } from './ligacoes.ts'

// o app tem a própria lista para não baixar o MediaPipe só para desenhar
it('liga os mesmos pontos que o MediaPipe', () => {
  const emOrdem = (lista: readonly { start: number; end: number }[]) =>
    lista.map(({ start, end }) => `${start}-${end}`).sort()
  expect(emOrdem(LIGACOES)).toEqual(emOrdem(HandLandmarker.HAND_CONNECTIONS))
})
