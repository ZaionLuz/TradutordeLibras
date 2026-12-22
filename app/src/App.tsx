import { useCallback, useRef, useState } from 'react'
import { useDetectorDeMaos } from './maos/useDetectorDeMaos.ts'

export default function App() {
  const [ligada, setLigada] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const telaRef = useRef<HTMLCanvasElement>(null)

  const aoFalhar = useCallback((mensagem: string) => {
    setErro(mensagem)
    setLigada(false)
  }, [])
  const { pronto, mao } = useDetectorDeMaos(ligada, videoRef, telaRef, aoFalhar)

  function alternarCamera() {
    setErro(null)
    setLigada(!ligada)
  }

  let situacao = 'Câmera desligada.'
  if (erro) situacao = erro
  else if (ligada && !pronto) situacao = 'Abrindo a câmera e carregando o detector…'
  else if (ligada) situacao = mao ? `Mão ${mao} detectada: 21 pontos.` : 'Nenhuma mão na imagem.'

  return (
    <main>
      <h1>Alfabeto manual de Libras</h1>
      <p>A imagem da câmera é processada neste navegador. Ela não é enviada nem gravada.</p>

      <button type="button" onClick={alternarCamera}>
        {ligada ? 'Desligar câmera' : 'Ligar câmera'}
      </button>

      <p role="status">{situacao}</p>

      <div className="camera" hidden={!ligada}>
        <video ref={videoRef} muted playsInline aria-label="Imagem da sua câmera" />
        <canvas ref={telaRef} aria-hidden="true" />
      </div>
    </main>
  )
}
