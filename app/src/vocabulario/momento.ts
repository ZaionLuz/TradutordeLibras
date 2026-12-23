import type { HandLandmarkerResult } from '@mediapipe/tasks-vision'
import type { Mao, Momento } from './trecho.ts'

/** As duas mãos, com x e y na mesma escala: a altura da imagem vale 1. */
export function momentoDoResultado(
  { landmarks, handedness }: Pick<HandLandmarkerResult, 'landmarks' | 'handedness'>,
  largura: number,
  altura: number,
  tempo: number,
): Momento {
  const maos: [Mao | null, Mao | null] = [null, null]
  landmarks
    .map((pontos, i) => ({ pontos, lado: handedness[i]?.[0] }))
    .toSorted((a, b) => (b.lado?.score ?? 0) - (a.lado?.score ?? 0))
    .forEach(({ pontos, lado }) => {
      // o detector recebe a imagem sem espelhar, então o lado é o da pessoa
      const vaga = lado?.categoryName === 'Left' ? 0 : 1
      // às vezes ele diz que as duas são a mesma: a menos certa fica com o outro lado
      const onde = maos[vaga] ? 1 - vaga : vaga
      maos[onde] = pontos.map(({ x, y }) => [(x * largura) / altura, y] as const)
    })
  return { tempo, maos }
}
