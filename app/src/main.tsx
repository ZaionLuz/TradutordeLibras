import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import LimiteDeErro from './LimiteDeErro.tsx'
import Raiz from './Raiz.tsx'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LimiteDeErro>
      <Raiz />
    </LimiteDeErro>
  </StrictMode>,
)
