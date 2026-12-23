import { expect, test, vi } from 'vitest'
import { criarLeitorDeSinais, interpretarSinal, type LeituraDeSinal } from './leitor.ts'
import { lerMetadadosDosSinais } from './metadados.ts'
import { PASSOS, POR_MAO, type Mao } from './trecho.ts'

const CLASSES = ['LUZ', 'SIM', 'outro']

test('só diz o sinal com confiança, e nunca diz "outro"', () => {
  expect(interpretarSinal([0.05, 0.9, 0.05], CLASSES, 0.8)).toEqual({ tipo: 'sinal', sinal: 'SIM', confianca: 0.9 })
  expect(interpretarSinal([0.25, 0.7, 0.05], CLASSES, 0.8)).toEqual({ tipo: 'nao-reconhecido' })
  expect(interpretarSinal([0.05, 0.05, 0.9], CLASSES, 0.8)).toEqual({ tipo: 'nao-reconhecido' })
  expect(interpretarSinal([NaN, NaN, NaN], CLASSES, 0.8)).toEqual({ tipo: 'nao-reconhecido' })
})

const mao = (x: number): Mao => Array.from({ length: 21 }, (_, k) => [x, 0.5 - k / 100] as const)

/** Parado, um movimento de 1 s e parado de novo. */
function sinalizar(receber: ReturnType<typeof criarLeitorDeSinais>['receber'], desde = 0) {
  for (let i = 0; i < 90; i++) {
    const x = Math.min(Math.max(i - 15, 0), 30) / 60
    receber({ tempo: desde + i / 30, maos: [null, mao(x)] })
  }
}

test('avisa que está lendo e entrega o sinal uma vez', async () => {
  const classificar = vi.fn(async () => Float32Array.of(0.95, 0.03, 0.02))
  const lidas: LeituraDeSinal[] = []
  const leitor = criarLeitorDeSinais({ classes: CLASSES, limiar: 0.8, classificar }, (l) => lidas.push(l), () => {})
  sinalizar(leitor.receber)
  await Promise.resolve()

  expect(classificar).toHaveBeenCalledTimes(1)
  expect((classificar.mock.calls as unknown as [Float32Array][])[0][0]).toHaveLength(PASSOS * 2 * POR_MAO)
  expect(lidas.map((l) => l.tipo)).toEqual(['sinalizando', 'sinal'])

  sinalizar(leitor.receber, 3)
  await Promise.resolve()
  expect(lidas.map((l) => l.tipo)).toEqual(['sinalizando', 'sinal', 'sinalizando', 'sinal'])
})

test('uma resposta que chega depois de desligar é ignorada', async () => {
  const aoLer = vi.fn()
  const classificar = async () => Float32Array.of(0.95, 0.03, 0.02)
  const leitor = criarLeitorDeSinais({ classes: CLASSES, limiar: 0.8, classificar }, aoLer, () => {})
  sinalizar(leitor.receber)
  leitor.parar()
  await Promise.resolve()
  expect(aoLer.mock.calls.map(([l]) => l.tipo)).toEqual(['sinalizando'])
})

test('se a rede falhar, avisa uma vez e para', async () => {
  const aoFalhar = vi.fn()
  const classificar = () => Promise.reject(new Error('quebrou'))
  const leitor = criarLeitorDeSinais({ classes: CLASSES, limiar: 0.8, classificar }, () => {}, aoFalhar)
  sinalizar(leitor.receber)
  await new Promise((r) => setTimeout(r))
  sinalizar(leitor.receber, 3)
  await new Promise((r) => setTimeout(r))
  expect(aoFalhar).toHaveBeenCalledTimes(1)
})

const bom = {
  classes: ['SIM', 'ÁRVORE', 'CAIR', 'outro'],
  limiar: 0.7,
  versaoDoTrecho: 1,
  medido: { certos: 0.8, trocados: 0.05, semResposta: 0.15, desconhecidosAceitos: 0.1, gravacoes: 700 },
}

test('lê os metadados e põe os sinais em ordem', () => {
  const lidos = lerMetadadosDosSinais(JSON.stringify(bom))!
  expect(lidos.sinais).toEqual(['ÁRVORE', 'CAIR', 'SIM'])
  expect(lidos.classes).toEqual(bom.classes)
  expect(lerMetadadosDosSinais('<!doctype html>')).toBeNull()
})

test.each([
  ['outro recorte', { versaoDoTrecho: 2 }],
  ['limiar', { limiar: 0 }],
  ['sinais', { classes: ['SIM', 'SIM'] }],
  ['medidas', { medido: null }],
])('recusa um modelo inválido: %s', (motivo, mudanca) => {
  expect(() => lerMetadadosDosSinais(JSON.stringify({ ...bom, ...mudanca }))).toThrow(motivo)
})
