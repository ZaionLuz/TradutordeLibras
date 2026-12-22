/**
 * Content Security Policy: o navegador recusa qualquer conexão que não seja com o próprio app.
 * É isso que impede o MediaPipe de enviar métricas para o Google.
 *
 * 'wasm-unsafe-eval' é necessário para o MediaPipe e o onnxruntime compilarem o WebAssembly.
 * No modo de desenvolvimento o Vite injeta scripts e estilos embutidos, por isso o 'unsafe-inline'.
 */
export function politicaDeSeguranca(dev: boolean): string {
  const embutido = dev ? " 'unsafe-inline'" : ''
  return [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval'${embutido}`,
    `style-src 'self'${embutido}`,
    "connect-src 'self'",
    "img-src 'self' data:",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ')
}
