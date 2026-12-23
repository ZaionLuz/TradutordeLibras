import { lerMetadados, type Metadados } from './metadados.ts'
import { abrirModelo, PASTA_DO_MODELO } from './sessao.ts'
import { umaVez } from './umaVez.ts'

export interface Modelo extends Metadados {
  /** Recebe os 63 números normalizados e devolve uma probabilidade por classe. */
  classificar: (entrada: number[]) => Promise<Float32Array>
}

/** O que o modelo conhece, sem baixar o modelo. Devolve null quando não há modelo treinado. */
export const carregarMetadados = umaVez(async (): Promise<Metadados | null> => {
  const resposta = await fetch(`${PASTA_DO_MODELO}letras.json`)
  return resposta.ok ? lerMetadados(await resposta.text()) : null
})

/** Baixa o modelo e o que o roda: só chame quando for reconhecer. */
export const carregarModelo = umaVez(async (): Promise<Modelo | null> => {
  const metadados = await carregarMetadados()
  if (!metadados) return null
  const pedido = { arquivo: 'letras', entrada: 'pontos', forma: [1, 63] }
  return { ...metadados, classificar: await abrirModelo(pedido, metadados.classes.length) }
})
