// o WebAssembly é servido pelo próprio app: a CSP não deixa buscar em CDN
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

// copiados de treino/saida/ por scripts/copiar-modelo.mjs
export const PASTA_DO_MODELO = `${import.meta.env.BASE_URL}modelo/`

export type Classificar = (entrada: ArrayLike<number>) => Promise<Float32Array>

/**
 * Baixa o onnxruntime (cerca de 15 MB, uma vez só) e um modelo. Uma rodada com zeros confirma que
 * ele roda e que tem uma saída para cada classe.
 */
export async function abrirModelo(
  { arquivo, entrada, forma }: { arquivo: string; entrada: string; forma: number[] },
  quantasClasses: number,
): Promise<Classificar> {
  const ort = await import('onnxruntime-web/wasm')
  ort.env.wasm.wasmPaths = { wasm: wasmUrl }
  ort.env.wasm.numThreads = 1 // várias threads exigiriam cabeçalhos especiais no servidor
  const sessao = await ort.InferenceSession.create(`${PASTA_DO_MODELO}${arquivo}.onnx`)

  const classificar: Classificar = async (numeros) => {
    const tensor = new ort.Tensor('float32', Float32Array.from(numeros), forma)
    const saida = await sessao.run({ [entrada]: tensor })
    return saida.probabilidades.data as Float32Array
  }
  const teste = await classificar(new Float32Array(forma.reduce((a, b) => a * b)))
  if (teste.length !== quantasClasses) {
    throw new Error(`O modelo não combina com o ${arquivo}.json. Treine de novo.`)
  }
  return classificar
}
