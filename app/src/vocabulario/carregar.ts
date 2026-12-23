import { buscarTexto } from '../modelo/buscar.ts'
import { abrirModelo, type Classificar } from '../modelo/sessao.ts'
import { umaVez } from '../modelo/umaVez.ts'
import type { Exemplo } from './exemplo.ts'
import { lerMetadadosDosSinais, type MetadadosDosSinais } from './metadados.ts'
import { PASSOS, POR_MAO } from './trecho.ts'

export interface ModeloDosSinais extends MetadadosDosSinais {
  classificar: Classificar
}

/** O que a rede dos sinais conhece, sem baixar a rede. Devolve null quando ela não foi treinada. */
export const carregarMetadadosDosSinais = umaVez(async (): Promise<MetadadosDosSinais | null> => {
  const texto = await buscarTexto('sinais.json')
  return texto === null ? null : lerMetadadosDosSinais(texto)
})

/** Baixa a rede e o que a roda: só chame quando for reconhecer. */
export const carregarModeloDosSinais = umaVez(async (): Promise<ModeloDosSinais | null> => {
  const metadados = await carregarMetadadosDosSinais()
  if (!metadados) return null
  const pedido = { arquivo: 'sinais', entrada: 'trecho', forma: [1, PASSOS, 2 * POR_MAO] }
  return { ...metadados, classificar: await abrirModelo(pedido, metadados.classes.length) }
})

/** Uma gravação de cada sinal, só com os pontos. */
export const carregarExemplos = umaVez(async (): Promise<Record<string, Exemplo>> => {
  const texto = await buscarTexto('exemplos.json')
  if (texto === null) throw new Error('Não há exemplos.')
  return JSON.parse(texto)
})
