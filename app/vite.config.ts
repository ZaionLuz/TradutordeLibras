import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { politicaDeSeguranca } from './csp.ts'

const politicaNoHtml: Plugin = {
  name: 'politica-de-seguranca',
  transformIndexHtml(_html, contexto) {
    return [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: politicaDeSeguranca(Boolean(contexto.server)),
        },
        injectTo: 'head-prepend',
      },
    ]
  },
}

export default defineConfig({
  plugins: [react(), politicaNoHtml],
  // prepara o onnxruntime na partida: sem isso o Vite recarrega a página no primeiro uso
  optimizeDeps: { include: ['onnxruntime-web/wasm'] },
})
