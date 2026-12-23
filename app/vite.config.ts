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
  // endereços relativos: o mesmo dist/ funciona na raiz e em /TradutordeLibras/ (GitHub Pages)
  base: './',
  plugins: [react(), politicaNoHtml],
  // prepara os dois na partida: sem isso o Vite recarrega a página quando a câmera é ligada
  optimizeDeps: { include: ['@mediapipe/tasks-vision', 'onnxruntime-web/wasm'] },
})
