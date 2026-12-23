import { useCallback, useRef, useState } from 'react'
import Coleta from './coleta/Coleta.tsx'
import type { Quadro } from './maos/quadro.ts'
import { useDetectorDeMaos } from './maos/useDetectorDeMaos.ts'
import Reconhecimento from './reconhecimento/Reconhecimento.tsx'

type Tela = 'reconhecer' | 'coleta'
type Consumidor = (quadro: Quadro | null) => void

export default function App() {
  const [telaAtual, setTelaAtual] = useState<Tela>('reconhecer')
  const [ligada, setLigada] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const telaRef = useRef<HTMLCanvasElement>(null)
  const reconhecimentoRef = useRef<Consumidor | null>(null)
  const coletaRef = useRef<Consumidor | null>(null)
  // o detector entrega cada quadro às duas telas; cada uma decide se usa
  const aoQuadroRef = useRef<Consumidor>((quadro) => {
    reconhecimentoRef.current?.(quadro)
    coletaRef.current?.(quadro)
  })

  const aoFalhar = useCallback((mensagem: string) => {
    setErro(mensagem)
    setLigada(false)
  }, [])
  const { fase, mao } = useDetectorDeMaos(ligada, videoRef, telaRef, aoFalhar, aoQuadroRef)

  function alternarCamera() {
    setErro(null)
    setLigada(!ligada)
  }

  let situacao = 'Câmera desligada.'
  if (erro) situacao = erro
  else if (fase === 'permissao') situacao = 'Permita o uso da câmera quando o navegador perguntar.'
  else if (fase === 'carregando') situacao = 'Carregando o detector de mãos…'
  else if (fase === 'pronta') situacao = mao ? `Mão ${mao} detectada: 21 pontos.` : 'Nenhuma mão na imagem.'

  const aba = (tela: Tela, nome: string) => (
    <button type="button" aria-pressed={telaAtual === tela} onClick={() => setTelaAtual(tela)}>
      {nome}
    </button>
  )

  return (
    <main>
      <header>
        <div>
          <h1>Alfabeto manual de Libras</h1>
          <p>A imagem da câmera é processada neste navegador. Ela não é enviada nem gravada.</p>
        </div>
        <nav className="botoes" aria-label="Telas">
          {aba('reconhecer', 'Reconhecer')}
          {aba('coleta', 'Coletar amostras')}
        </nav>
      </header>

      <div className="conteudo">
        <div>
          <button type="button" className={ligada ? undefined : 'principal'} onClick={alternarCamera}>
            {ligada ? 'Desligar câmera' : 'Ligar câmera'}
          </button>

          <p role="status">{situacao}</p>

          {!ligada && <p className="espera">Mostre a mão inteira para a câmera, de frente e com boa luz.</p>}
          <div className="camera" hidden={!ligada}>
            <video ref={videoRef} muted playsInline aria-label="Imagem da sua câmera" />
            <canvas ref={telaRef} aria-hidden="true" />
          </div>
        </div>

        <Reconhecimento
          visivel={telaAtual === 'reconhecer'}
          ligada={ligada}
          cameraPronta={fase === 'pronta'}
          aoQuadroRef={reconhecimentoRef}
        />

        <Coleta
          visivel={telaAtual === 'coleta'}
          cameraPronta={fase === 'pronta'}
          aoQuadroRef={coletaRef}
        />
      </div>
    </main>
  )
}
