// Copia o WebAssembly do MediaPipe para public/, para o app não buscar nada em CDN.
import { cpSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const caminho = (relativo) => fileURLToPath(new URL(relativo, import.meta.url))
const destino = caminho('../public/wasm')

// o pacote traz outras variantes, que somam 50 MB: FilesetResolver.forVisionTasks só pede esta
rmSync(destino, { recursive: true, force: true })
for (const nome of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  cpSync(caminho(`../node_modules/@mediapipe/tasks-vision/wasm/${nome}`), `${destino}/${nome}`)
}
