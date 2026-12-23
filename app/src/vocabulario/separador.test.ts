import { expect, test } from 'vitest'
import { criarSeparador, PAUSA_S, type Separacao } from './separador.ts'
import { montarEntrada, type Mao, type Momento } from './trecho.ts'

/** Mão em pé com 0,2 de altura; a palma tem 0,09. */
const mao = (x: number, y: number): Mao =>
  Array.from({ length: 21 }, (_, k) => [x + (0.05 * k) / 20, y - (0.2 * k) / 20] as const)

const entre = (a: number, b: number, parte: number) => a + (b - a) * parte

/** Cada etapa leva a mão direita até um ponto no tempo dado; `null` tira a mão da imagem. */
function filmar(etapas: { ate: [number, number] | null; s: number }[], fps = 30): Momento[] {
  const momentos: Momento[] = []
  let lugar: [number, number] = [0.5, 0.9]
  let tempo = 0
  for (const { ate, s } of etapas) {
    const quadros = Math.round(s * fps)
    for (let i = 1; i <= quadros; i++) {
      const parte = i / quadros
      const onde = ate && mao(entre(lugar[0], ate[0], parte), entre(lugar[1], ate[1], parte))
      momentos.push({ tempo: (tempo += 1 / fps), maos: [null, onde] })
    }
    if (ate) lugar = ate
  }
  return momentos
}

const ver = (momentos: Momento[]): Separacao[] => {
  const separador = criarSeparador()
  return momentos.map(separador.ver)
}
const sinais = (separacoes: Separacao[]) => separacoes.filter((s) => s.tipo === 'sinal')

const PARADA = { ate: [0.5, 0.9] as [number, number], s: 1 }
const SINAL = [
  { ate: [0.5, 0.4] as [number, number], s: 0.4 },
  { ate: [0.9, 0.4] as [number, number], s: 0.6 },
  { ate: [0.5, 0.9] as [number, number], s: 0.4 },
]

test.each([30, 15])('entrega o sinal uma vez, depois da pausa (%i quadros por segundo)', (fps) => {
  const vistas = ver(filmar([PARADA, ...SINAL, PARADA], fps))
  expect(sinais(vistas)).toHaveLength(1)
  const quando = vistas.findIndex((s) => s.tipo === 'sinal') / fps
  expect(quando).toBeGreaterThan(2.4 + PAUSA_S - 0.1)
  expect(quando).toBeLessThan(2.4 + PAUSA_S + 0.1)
})

test('dois sinais com uma pausa entre eles', () => {
  expect(sinais(ver(filmar([PARADA, ...SINAL, PARADA, ...SINAL, PARADA])))).toHaveLength(2)
})

test('o trecho entregue dá a mesma entrada que a gravação inteira', () => {
  const filme = filmar([PARADA, ...SINAL, PARADA])
  const [sinal] = sinais(ver(filme))
  const obtida = montarEntrada(sinal.momentos)!
  montarEntrada(filme)!.forEach((valor, i) => expect(obtida[i]).toBeCloseTo(valor, 5))
})

test('uma pausa curta não corta o sinal', () => {
  const pausa = { ate: [0.9, 0.4] as [number, number], s: 0.5 }
  expect(sinais(ver(filmar([PARADA, SINAL[0], SINAL[1], pausa, SINAL[2], PARADA])))).toHaveLength(1)
})

test('mão parada não é sinal', () => {
  const vistas = ver(filmar([PARADA, PARADA, PARADA]))
  expect(new Set(vistas.map((s) => s.tipo))).toEqual(new Set(['parado']))
})

test('a mão que sai da imagem encerra o sinal', () => {
  expect(sinais(ver(filmar([PARADA, SINAL[0], SINAL[1], { ate: null, s: 1 }])))).toHaveLength(1)
})

test('movimento sem fim é descartado, e o sinal seguinte vale', () => {
  const agitar = Array.from({ length: 8 }, () => [SINAL[1], { ate: [0.5, 0.4] as [number, number], s: 0.6 }]).flat()
  const vistas = ver(filmar([PARADA, ...agitar, PARADA, PARADA, ...SINAL, PARADA]))
  expect(vistas.some((s) => s.tipo === 'longo')).toBe(true)
  expect(sinais(vistas)).toHaveLength(1)
})
