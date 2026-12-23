import { lazy, Suspense } from 'react'
import App from './App.tsx'

const Revisao = lazy(() => import('./revisao/Revisao.tsx'))

/** O app, ou a tela de quem revisa os sinais, aberta por ?revisar no endereço. */
export default function Raiz() {
  const revisando = new URLSearchParams(location.search).has('revisar')
  return <Suspense>{revisando ? <Revisao /> : <App />}</Suspense>
}
