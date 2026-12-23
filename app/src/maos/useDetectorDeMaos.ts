import type { HandLandmarker } from '@mediapipe/tasks-vision'
import { useEffect, useState, type RefObject } from 'react'
import { mensagemDeErro } from '../camera/erros.ts'
import { desenharMaos } from './desenhar.ts'
import { LIGACOES } from './ligacoes.ts'
import { quadroDoResultado, type Lado, type Quadro } from './quadro.ts'

/**
 * Tudo vem do próprio app (public/), nada de CDN. O MediaPipe só é baixado aqui: quem só visita
 * a página não gasta esses dados.
 * `IMAGE` analisa cada foto sozinha; `VIDEO` acompanha a mão de um quadro para o outro.
 */
export async function criarDetector(runningMode: 'VIDEO' | 'IMAGE' = 'VIDEO') {
  const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
  const pasta = import.meta.env.BASE_URL
  const arquivos = await FilesetResolver.forVisionTasks(`${pasta}wasm`)
  const criar = (delegate: 'GPU' | 'CPU') =>
    HandLandmarker.createFromOptions(arquivos, {
      baseOptions: { modelAssetPath: `${pasta}models/hand_landmarker.task`, delegate },
      runningMode,
      numHands: 1,
    })
  // alguns computadores não conseguem usar a placa de vídeo
  return criar('GPU').catch(() => criar('CPU'))
}

export type Fase = 'desligada' | 'permissao' | 'carregando' | 'pronta'

/**
 * Enquanto `ligada` for true: abre a webcam, procura a mão em cada quadro e desenha os pontos.
 * Cada quadro analisado é entregue à função guardada em `aoQuadroRef`.
 * Ao desligar, libera a câmera e o detector.
 */
export function useDetectorDeMaos(
  ligada: boolean,
  videoRef: RefObject<HTMLVideoElement | null>,
  telaRef: RefObject<HTMLCanvasElement | null>,
  aoFalhar: (mensagem: string) => void,
  aoQuadroRef: RefObject<((quadro: Quadro | null) => void) | null>,
) {
  const [fase, setFase] = useState<Fase>('desligada')
  const [mao, setMao] = useState<Lado | null>(null)

  useEffect(() => {
    const video = videoRef.current
    const tela = telaRef.current
    const contexto = tela?.getContext('2d')
    if (!ligada || !video || !tela || !contexto) return

    let encerrado = false
    let pedido = 0
    let ultimoQuadro = -1
    let camera: MediaStream | undefined
    let detector: HandLandmarker | undefined

    const liberar = () => {
      camera?.getTracks().forEach((trilha) => trilha.stop())
      detector?.close()
      camera = undefined
      detector = undefined
    }

    const falhar = (erro: unknown) => {
      if (!encerrado) aoFalhar(mensagemDeErro(erro))
    }

    const analisar = () => {
      if (encerrado || !detector) return
      try {
        if (video.videoWidth && video.currentTime !== ultimoQuadro) {
          ultimoQuadro = video.currentTime
          if (tela.width !== video.videoWidth || tela.height !== video.videoHeight) {
            tela.width = video.videoWidth
            tela.height = video.videoHeight
          }
          const resultado = detector.detectForVideo(video, performance.now())
          desenharMaos(contexto, resultado.landmarks, LIGACOES)
          const quadro = quadroDoResultado(resultado, video.videoWidth, video.videoHeight)
          setMao(quadro?.mao ?? null)
          aoQuadroRef.current?.(quadro)
        }
      } catch (erro) {
        falhar(erro)
        return
      }
      pedido = requestAnimationFrame(analisar)
    }

    const iniciar = async () => {
      if (!navigator.mediaDevices) {
        throw new Error('a câmera só funciona em localhost ou em um endereço HTTPS')
      }
      setFase('permissao')
      // baixa o detector enquanto a pessoa responde ao pedido da câmera
      const criando = criarDetector().then((novo) => {
        detector = novo
        if (encerrado) liberar()
      })
      criando.catch(() => {}) // o erro é tratado no await abaixo, se a câmera abrir
      camera = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      })
      if (encerrado) return liberar()
      setFase('carregando')
      video.srcObject = camera
      await video.play()
      await criando
      if (encerrado) return liberar()
      setFase('pronta')
      pedido = requestAnimationFrame(analisar)
    }

    iniciar().catch(falhar)

    return () => {
      encerrado = true
      cancelAnimationFrame(pedido)
      liberar()
      video.srcObject = null
      contexto.clearRect(0, 0, tela.width, tela.height)
      setFase('desligada')
      setMao(null)
    }
  }, [ligada, videoRef, telaRef, aoFalhar, aoQuadroRef])

  return { fase, mao }
}
