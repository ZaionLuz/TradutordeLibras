// Copia o WebAssembly do MediaPipe para public/, para o app não buscar nada em CDN.
import { cpSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const caminho = (relativo) => fileURLToPath(new URL(relativo, import.meta.url))

cpSync(caminho('../node_modules/@mediapipe/tasks-vision/wasm'), caminho('../public/wasm'), {
  recursive: true,
})
