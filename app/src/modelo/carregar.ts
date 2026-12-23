// o WebAssembly é servido pelo próprio app: a CSP não deixa buscar em CDN
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { lerMetadados, type Metadados } from './metadados.ts'
import { umaVez } from './umaVez.ts'

export interface Modelo extends Metadados {
  /** Recebe os 63 números normalizados e devolve uma probabilidade por classe. */
  classificar: (entrada: number[]) => Promise<Float32Array>
}

// copiados de treino/saida/ por scripts/copiar-modelo.mjs
const PASTA = `${import.meta.env.BASE_URL}modelo/`

/** O que o modelo conhece, sem baixar o modelo. Devolve null quando não há modelo treinado. */
export const carregarMetadados = umaVez(async (): Promise<Metadados | null> => {
  const resposta = await fetch(`${PASTA}letras.json`)
  return resposta.ok ? lerMetadados(await resposta.text()) : null
})

/** Baixa o onnxruntime (cerca de 15 MB) e o modelo: só chame quando for reconhecer. */
export const carregarModelo = umaVez(async (): Promise<Modelo | null> => {
  const metadados = await carregarMetadados()
  if (!metadados) return null

  const ort = await import('onnxruntime-web/wasm')
  ort.env.wasm.wasmPaths = { wasm: wasmUrl }
  ort.env.wasm.numThreads = 1 // várias threads exigiriam cabeçalhos especiais no servidor
  const sessao = await ort.InferenceSession.create(`${PASTA}letras.onnx`)

  const classificar = async (entrada: number[]) => {
    const tensor = new ort.Tensor('float32', Float32Array.from(entrada), [1, 63])
    const saida = await sessao.run({ pontos: tensor })
    return saida.probabilidades.data as Float32Array
  }

  // uma rodada com zeros: confirma que o modelo roda e que combina com o letras.json
  const teste = await classificar(new Array<number>(63).fill(0))
  if (teste.length !== metadados.classes.length) {
    throw new Error('O modelo não combina com o letras.json. Treine de novo.')
  }
  return { ...metadados, classificar }
})
