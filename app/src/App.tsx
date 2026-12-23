import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Abertura from './Abertura.tsx'
import Camera from './camera/Camera.tsx'
import Coleta from './coleta/Coleta.tsx'
import type { Quadro } from './maos/quadro.ts'
import { useDetectorDeMaos, type Consumidor } from './maos/useDetectorDeMaos.ts'
import Pratica from './pratica/Pratica.tsx'
import type { OQue } from './pratica/rodada.ts'
import Reconhecimento from './reconhecimento/Reconhecimento.tsx'
import Mao from './sinais/Mao.tsx'
import Sobre from './Sobre.tsx'
import { montar, MONTAGEM_VAZIA } from './texto/montagem.ts'
import { carregarMetadadosDosSinais } from './vocabulario/carregar.ts'
import GuiaDeSinais from './vocabulario/GuiaDeSinais.tsx'
import type { MetadadosDosSinais } from './vocabulario/metadados.ts'
import type { Momento } from './vocabulario/trecho.ts'
import Vocabulario from './vocabulario/Vocabulario.tsx'

type Tela = 'inicio' | 'uso' | 'coleta'
export type Modo = 'letras' | 'sinais' | 'praticar'
const MODOS: Record<Modo, string> = { letras: 'Letras', sinais: 'Sinais', praticar: 'Praticar' }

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
  const [modo, setModo] = useState<Modo>('letras')
  const [oQuePraticar, setOQuePraticar] = useState<OQue>('letras')
  const [frase, setFrase] = useState<string[]>([])
  // undefined: ainda não carregou; null: a rede dos sinais não existe ou falhou, e o app só lê letras
  const [sinais, setSinais] = useState<MetadadosDosSinais | null | undefined>(undefined)
  useEffect(() => {
    // se falhou ao abrir a página, tenta de novo quando a câmera é ligada
    carregarMetadadosDosSinais().then(setSinais, (falha) => {
      console.error(falha)
      setSinais(null)
    })
  }, [ligada])
  const videoRef = useRef<HTMLVideoElement>(null)
  const telaRef = useRef<HTMLCanvasElement>(null)
  const botaoRef = useRef<HTMLButtonElement>(null)
  const principalRef = useRef<HTMLElement>(null)
  const reconhecimentoRef = useRef<((quadro: Quadro | null) => void) | null>(null)
  const coletaRef = useRef<((quadro: Quadro | null) => void) | null>(null)
  const sinaisRef = useRef<((momento: Momento) => void) | null>(null)
  // o detector entrega cada quadro a todas as telas; cada uma decide se usa
  const aoQuadroRef = useRef<Consumidor>((quadro, momento) => {
    reconhecimentoRef.current?.(quadro)
    coletaRef.current?.(quadro)
    sinaisRef.current?.(momento)
  })
  const lendoSinais = tela === 'uso' && modo === 'sinais' && sinais !== null
  const praticando = tela === 'uso' && modo === 'praticar'

  const aoFalhar = useCallback((mensagem: string) => {
    setErro(mensagem)
    setLigada(false)
  }, [])
  const { fase, mao } = useDetectorDeMaos(
    ligada,
    lendoSinais || (praticando && oQuePraticar === 'sinais') ? 2 : 1,
    videoRef,
    telaRef,
    aoFalhar,
    aoQuadroRef,
  )

  function alternarCamera() {
    setErro(null)
    setLigada(!ligada)
  }

  function comecar(com: Modo) {
    trocar(
      () => {
        setModo(com)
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
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="topo" data-tela={tela}>
        {/* recarrega a página: volta ao começo com a câmera desligada */}
        <a className="marca" href={import.meta.env.BASE_URL}>
          <Mao letra="L" />
          Alfabeto manual de Libras
        </a>
        {tela === 'uso' && (
          <div className="lados" role="group" aria-label="O que fazer com a câmera">
            {(sinais ? (['letras', 'sinais', 'praticar'] as const) : (['letras', 'praticar'] as const)).map((qual) => (
              <button key={qual} type="button" aria-pressed={modo === qual} onClick={() => setModo(qual)}>
                {MODOS[qual]}
              </button>
            ))}
          </div>
        )}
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
              {!lendoSinais && !praticando && <a href="#alfabeto">Alfabeto</a>}
              {sinais && tela === 'inicio' && <a href="#sinais">Sinais</a>}
              <a href="#como-funciona">Como funciona</a>
            </>
          )}
        </nav>
      </header>

      {/* recebe o foco quando a tela muda, para o leitor de tela e o teclado seguirem dali */}
      <main id="conteudo" className="pagina" data-tela={tela} ref={principalRef} tabIndex={-1}>
        {tela === 'inicio' ? (
          <Abertura comSinais={sinais !== null} aoLigar={comecar} />
        ) : (
          <>
            {tela === 'uso' && (
              <h1 className="so-para-leitor">
                {praticando ? 'Praticar com a câmera' : `Reconhecer ${lendoSinais ? 'sinais' : 'letras'} pela câmera`}
              </h1>
            )}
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
          visivel={tela !== 'coleta' && !lendoSinais && !praticando}
          emUso={tela === 'uso'}
          ligada={ligada}
          cameraPronta={fase === 'pronta'}
          montagem={montagem}
          acionar={acionar}
          aoQuadroRef={reconhecimentoRef}
        />

        {sinais && tela === 'inicio' && <GuiaDeSinais sinais={sinais.sinais} atual={null} />}
        {sinais && lendoSinais && (
          <Vocabulario
            ligada={ligada}
            cameraPronta={fase === 'pronta'}
            sinais={sinais.sinais}
            frase={frase}
            mudarFrase={setFrase}
            aoMomentoRef={sinaisRef}
          />
        )}
        {praticando && (
          <Pratica
            ligada={ligada}
            cameraPronta={fase === 'pronta'}
            sinais={sinais?.sinais ?? null}
            oQue={oQuePraticar}
            mudarOQue={setOQuePraticar}
            aoQuadroRef={reconhecimentoRef}
            aoMomentoRef={sinaisRef}
          />
        )}
        {tela !== 'coleta' && <Sobre sinais={sinais ?? null} />}

        <Coleta visivel={tela === 'coleta'} cameraPronta={fase === 'pronta'} aoQuadroRef={coletaRef} />
      </main>

      <footer className="rodape">
        <div>
          <h2>O projeto</h2>
          <p>
            Feito por <a href="https://zaionluz.github.io/Portifolio/">Zaion</a>, estudante de Ciência da
            Computação.
          </p>
          <p>
            <a href="https://github.com/ZaionLuz/TradutordeLibras">Código no GitHub</a>
          </p>
          <p>
            <a href="https://github.com/ZaionLuz/TradutordeLibras/issues">Avisar de um problema</a>
          </p>
        </div>
        <div>
          <h2>De onde vêm os dados</h2>
          <p>
            Letras: fotos do{' '}
            <a href="https://doi.org/10.17632/k4gs3bmx5k.5">Brazilian Sign Language Alphabet</a>, de
            Passos, Fernandes e Comunello, com a licença{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br">CC BY 4.0</a>.
          </p>
          {sinais && (
            <p>
              Sinais e exemplos: <a href="https://doi.org/10.5281/zenodo.21398895">LIBRAS-EQT-UECE</a>, da
              Universidade Estadual do Ceará, adaptado e usado sem fins comerciais, como pede a licença{' '}
              <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.pt-br">CC BY-NC 4.0</a>.
            </p>
          )}
        </div>
        {tela !== 'coleta' && (
          <div>
            <h2>Ajude a melhorar</h2>
            <p>
              O app aprende melhor com mãos diferentes. A coleta guarda só os pontos da mão, em um arquivo que
              fica com você.
            </p>
            <p>
              <button type="button" className="ligacao" onClick={() => irPara('coleta')}>
                Coletar amostras
              </button>
            </p>
          </div>
        )}
      </footer>
    </>
  )
}
