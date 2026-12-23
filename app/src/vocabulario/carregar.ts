import { abrirModelo, PASTA_DO_MODELO, type Classificar } from '../modelo/sessao.ts'
import { umaVez } from '../modelo/umaVez.ts'
import type { Exemplo } from './exemplo.ts'
import { lerMetadadosDosSinais, type MetadadosDosSinais } from './metadados.ts'
import { PASSOS, POR_MAO } from './trecho.ts'

export interface ModeloDosSinais extends MetadadosDosSinais {
  classificar: Classificar
}

/** O que a rede dos sinais conhece, sem baixar a rede. Devolve null quando ela não foi treinada. */
export const carregarMetadadosDosSinais = umaVez(async (): Promise<MetadadosDosSinais | null> => {
  const resposta = await fetch(`${PASTA_DO_MODELO}sinais.json`)
  return resposta.ok ? lerMetadadosDosSinais(await resposta.text()) : null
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
  const resposta = await fetch(`${PASTA_DO_MODELO}exemplos.json`)
  if (!resposta.ok) throw new Error('Não foi possível carregar os exemplos.')
  return resposta.json()
})
