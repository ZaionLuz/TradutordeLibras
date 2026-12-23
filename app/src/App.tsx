import { useCallback, useReducer, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Abertura from './Abertura.tsx'
import Camera from './camera/Camera.tsx'
import Coleta from './coleta/Coleta.tsx'
import type { Quadro } from './maos/quadro.ts'
import { useDetectorDeMaos } from './maos/useDetectorDeMaos.ts'
import Reconhecimento from './reconhecimento/Reconhecimento.tsx'
import Mao from './sinais/Mao.tsx'
import { montar, MONTAGEM_VAZIA } from './texto/montagem.ts'

type Tela = 'inicio' | 'uso' | 'coleta'
type Consumidor = (quadro: Quadro | null) => void

/** Muda a página de uma vez, animando a troca quando o navegador sabe e a pessoa não evita movimento. */
function trocar(mudar: () => void, depois?: () => void) {
  const agora = () => {
    flushSync(mudar)
    depois?.()
  }
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (parado || !document.startViewTransition) agora()
  else document.startViewTransition(agora)
}

export default function App() {
  const [tela, setTela] = useState<Tela>('inicio')
  const [ligada, setLigada] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [montagem, acionar] = useReducer(montar, MONTAGEM_VAZIA)
  const videoRef = useRef<HTMLVideoElement>(null)
  const telaRef = useRef<HTMLCanvasElement>(null)
  const botaoRef = useRef<HTMLButtonElement>(null)
  const principalRef = useRef<HTMLElement>(null)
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

  function comecar() {
    trocar(
      () => {
        setTela('uso')
        setLigada(true)
      },
      // o botão clicado some com a abertura: o foco do teclado vai para o que ficou no lugar
      () => botaoRef.current?.focus(),
    )
  }

  function irPara(nova: Tela) {
    trocar(
      () => setTela(nova),
      () => {
        window.scrollTo(0, 0)
        principalRef.current?.focus({ preventScroll: true })
      },
    )
  }

  return (
    <>
      <header className="topo" data-tela={tela}>
        {/* recarrega a página: volta ao começo com a câmera desligada */}
        <a className="marca" href={import.meta.env.BASE_URL}>
          <Mao letra="L" />
          Alfabeto manual de Libras
        </a>
        <nav aria-label="Principal">
          {tela === 'coleta' ? (
            <button
              type="button"
              className="ligacao"
              onClick={() => irPara(ligada || montagem.texto ? 'uso' : 'inicio')}
            >
              Voltar ao reconhecedor
            </button>
          ) : (
            <>
              <a href="#alfabeto">Alfabeto</a>
              <a href="#como-funciona">Como funciona</a>
            </>
          )}
        </nav>
      </header>

      {/* recebe o foco quando a tela muda, para o leitor de tela e o teclado seguirem dali */}
      <main className="pagina" data-tela={tela} ref={principalRef} tabIndex={-1}>
        {tela === 'inicio' ? (
          <Abertura aoLigar={comecar} />
        ) : (
          <>
            {tela === 'uso' && <h1 className="so-para-leitor">Reconhecer letras pela câmera</h1>}
            <Camera
              fase={fase}
              mao={mao}
              erro={erro}
              videoRef={videoRef}
              telaRef={telaRef}
              botaoRef={botaoRef}
              aoAlternar={alternarCamera}
            />
          </>
        )}

        <Reconhecimento
          visivel={tela !== 'coleta'}
          emUso={tela === 'uso'}
          ligada={ligada}
          cameraPronta={fase === 'pronta'}
          montagem={montagem}
          acionar={acionar}
          aoQuadroRef={reconhecimentoRef}
        />

        <Coleta visivel={tela === 'coleta'} cameraPronta={fase === 'pronta'} aoQuadroRef={coletaRef} />
      </main>

      <footer className="rodape">
        <p>
          Feito por <a href="https://zaionluz.github.io/Portifolio/">Zaion</a>, estudante de Ciência da
          Computação. O{' '}
          <a href="https://github.com/ZaionLuz/TradutordeLibras">código está no GitHub</a>.
        </p>
        <p>
          O modelo aprendeu com fotos do conjunto{' '}
          <a href="https://doi.org/10.17632/k4gs3bmx5k.5">Brazilian Sign Language Alphabet</a>, de
          Passos, Fernandes e Comunello, publicado com a licença{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br">CC BY 4.0</a>.
        </p>
        {tela !== 'coleta' && (
          <p>
            <button type="button" className="ligacao" onClick={() => irPara('coleta')}>
              Coletar amostras
            </button>{' '}
            para treinar o modelo com outras mãos.
          </p>
        )}
      </footer>
    </>
  )
}
