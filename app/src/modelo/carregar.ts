// o WebAssembly é servido pelo próprio app: a CSP não deixa buscar em CDN
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { lerMetadados, type Metadados } from './metadados.ts'

export interface Modelo extends Metadados {
  /** Recebe os 63 números normalizados e devolve uma probabilidade por classe. */
  classificar: (entrada: number[]) => Promise<Float32Array>
}

// copiados de treino/saida/ por scripts/copiar-modelo.mjs
const PASTA = `${import.meta.env.BASE_URL}modelo/`

let carregamento: Promise<Modelo | null> | undefined

/** Devolve null quando não há modelo treinado. Carrega uma vez só, mesmo se chamada de novo. */
export function carregarModelo(): Promise<Modelo | null> {
  // o onnxruntime dá erro se for iniciado duas vezes ao mesmo tempo (o StrictMode faz isso)
  return (carregamento ??= carregar())
}

async function carregar(): Promise<Modelo | null> {
  const resposta = await fetch(`${PASTA}letras.json`)
  if (!resposta.ok) return null
  const metadados = lerMetadados(await resposta.text())
  if (!metadados) return null

  // o onnxruntime só é baixado quando existe um modelo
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
}
