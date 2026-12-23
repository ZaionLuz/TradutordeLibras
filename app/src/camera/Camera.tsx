import type { RefObject } from 'react'
import type { Fase } from '../maos/useDetectorDeMaos.ts'
import type { Lado } from '../maos/quadro.ts'

interface Props {
  fase: Fase
  mao: Lado | 'duas' | null
  erro: string | null
  videoRef: RefObject<HTMLVideoElement | null>
  telaRef: RefObject<HTMLCanvasElement | null>
  botaoRef: RefObject<HTMLButtonElement | null>
  aoAlternar: () => void
}

const SITUACOES: Record<Exclude<Fase, 'pronta'>, string> = {
  desligada: 'Câmera desligada.',
  permissao: 'Permita o uso da câmera quando o navegador perguntar.',
  carregando: 'Carregando o detector de mãos. Na primeira vez, pode levar alguns segundos.',
}

export default function Camera({ fase, mao, erro, videoRef, telaRef, botaoRef, aoAlternar }: Props) {
  let situacao = mao === 'duas' ? 'Duas mãos' : mao ? `Mão ${mao}` : 'Nenhuma mão'
  if (erro) situacao = erro
  else if (fase !== 'pronta') situacao = SITUACOES[fase]
  const ligada = fase !== 'desligada'

  return (
    <section className="camera" data-fase={fase} aria-label="Câmera">
      <div className="espelho">
        {/* sem o botão de destacar o vídeo, que o Opera põe em cima da imagem */}
        <video
          ref={videoRef}
          muted
          playsInline
          disablePictureInPicture
          aria-label="Imagem da sua câmera"
        />
        <canvas ref={telaRef} aria-hidden="true" />
      </div>
      <p role="status" className="situacao">
        {situacao}
      </p>
      <button
        type="button"
        className={ligada ? undefined : 'principal'}
        ref={botaoRef}
        onClick={aoAlternar}
      >
        {ligada ? 'Desligar câmera' : 'Ligar câmera'}
      </button>
    </section>
  )
}
