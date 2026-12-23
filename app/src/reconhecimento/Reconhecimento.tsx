import { useEffect, useState, type Dispatch, type RefObject } from 'react'
import type { Quadro } from '../maos/quadro.ts'
import { carregarMetadados, carregarModelo, type Modelo } from '../modelo/carregar.ts'
import type { Leitura } from '../modelo/interpretar.ts'
import type { Metadados } from '../modelo/metadados.ts'
import { criarReconhecedor } from '../modelo/reconhecedor.ts'
import Escrita from '../sinais/Escrita.tsx'
import Guia from '../sinais/Guia.tsx'
import BotaoCopiar from '../texto/BotaoCopiar.tsx'
import { progresso, type Acao, type Montagem } from '../texto/montagem.ts'
import { useVoz } from '../voz/useVoz.ts'

const SEM_MAO: Leitura = { tipo: 'sem-mao' }

type LetraLida = Extract<Leitura, { letra: unknown }>

/** O que dizer quando não há letra e, se ajudar, o que fazer. */
const AVISOS: Record<Exclude<Leitura['tipo'], LetraLida['tipo']>, { estado: string; dica?: string }> = {
  'sem-mao': { estado: 'Mostre a mão para a câmera' },
  nenhum: { estado: 'Nenhum sinal' },
  'nao-reconhecido': { estado: 'Não reconhecido', dica: 'Compare a sua mão com o desenho.' },
  'falta-movimento': {
    estado: 'H ou K: falta o movimento',
    dica: 'Para o H, gire o punho. Para o K, suba a mão.',
  },
}

function comoFoiLida(lida: LetraLida) {
  if (lida.tipo === 'movimento') return 'Lida pelo movimento'
  // só o modelo sabe dizer quanto confia
  return lida.confianca === null
    ? 'Lida pela forma da mão'
    : `Confiança: ${Math.floor(lida.confianca * 100)}%`
}

interface Props {
  visivel: boolean
  /** Falso na primeira tela, que só mostra o guia e as explicações. */
  emUso: boolean
  ligada: boolean
  cameraPronta: boolean
  montagem: Montagem
  acionar: Dispatch<Acao>
  /** A tela deixa aqui a função que recebe cada quadro da câmera. */
  aoQuadroRef: RefObject<((quadro: Quadro | null) => void) | null>
}

export default function Reconhecimento(props: Props) {
  const { visivel, emUso, ligada, cameraPronta, montagem, acionar, aoQuadroRef } = props
  const [metadados, setMetadados] = useState<Metadados | null>(null)
  // undefined: ainda não carregou; null: não há modelo treinado
  const [modelo, setModelo] = useState<Modelo | null | undefined>(undefined)
  const [erro, setErro] = useState<string | null>(null)
  const [leitura, setLeitura] = useState(SEM_MAO)
  const { texto } = montagem
  const voz = useVoz()

  useEffect(() => {
    // se falhar aqui, o erro aparece ao carregar o modelo
    carregarMetadados().then(setMetadados, () => {})
  }, [])

  // o modelo só é baixado quando a câmera é ligada
  const vaiReconhecer = visivel && ligada
  useEffect(() => {
    if (!vaiReconhecer) return
    carregarModelo().then(
      (carregado) => {
        setModelo(carregado)
        setErro(null)
      },
      (falha: Error) => setErro(`Não foi possível carregar o modelo. ${falha.message}`),
    )
  }, [vaiReconhecer])

  const reconhecendo = visivel && cameraPronta
  useEffect(() => {
    if (!reconhecendo || !modelo) return
    const reconhecedor = criarReconhecedor(
      modelo,
      (lida, agora) => {
        setLeitura(lida)
        if (lida.tipo === 'movimento') acionar(lida)
        else acionar({ tipo: 'leitura', letra: lida.tipo === 'letra' ? lida.letra : null, agora })
      },
      (falha) => setErro(`O reconhecimento parou. ${falha}`),
    )
    aoQuadroRef.current = reconhecedor.receber
    return () => {
      reconhecedor.parar()
      aoQuadroRef.current = null
      // com a câmera desligada não chega um quadro "sem mão"
      setLeitura(SEM_MAO)
      acionar({ tipo: 'interromper' })
    }
  }, [reconhecendo, modelo, acionar, aoQuadroRef])

  const reconhecida = reconhecendo && 'letra' in leitura ? leitura : null
  // a letra do movimento já entrou quando aparece
  const andamento =
    reconhecida?.tipo === 'letra' ? progresso(montagem, reconhecida.letra) : reconhecida ? 1 : 0

  function aviso() {
    if (!ligada) return { estado: 'Ligue a câmera para continuar' }
    if (!cameraPronta || modelo === undefined || 'letra' in leitura) {
      return { estado: 'Preparando o reconhecimento…' }
    }
    return AVISOS[leitura.tipo]
  }

  function painel() {
    if (erro) {
      return (
        <p role="alert" className="ressalva">
          {erro}
        </p>
      )
    }
    if (modelo === null) {
      return (
        <p className="ressalva">
          Ainda não há um modelo treinado, então o app mostra só os pontos da mão. Para treinar, siga
          o arquivo treino/README.md do projeto.
        </p>
      )
    }
    const duvida = cameraPronta && leitura.tipo === 'nao-reconhecido'
    const { estado, dica } = aviso()
    return (
      <>
        {/* sem aria-live: a leitura muda o tempo todo e atrapalharia o leitor de tela */}
        <p className="ficha" data-acesa={reconhecida !== null} aria-hidden={!reconhecida}>
          {reconhecida ? reconhecida.letra : duvida ? '?' : ''}
        </p>
        <div>
          {reconhecida ? (
            <>
              <p className="estado">{comoFoiLida(reconhecida)}</p>
              <progress value={andamento} aria-label="Tempo até a letra entrar no texto" />
              {/* a legenda separa a barra (tempo) da confiança */}
              <p className="dica">{andamento < 1 ? 'Segure para escrever.' : 'Letra escrita.'}</p>
            </>
          ) : (
            <>
              <p className="estado">{estado}</p>
              {dica && <p className="dica">{dica}</p>}
            </>
          )}
        </div>
        {metadados?.aviso && (
          <p className="dica provisorio">
            Modelo provisório: pode errar. <a href="#limites">Veja os limites</a>
          </p>
        )}
      </>
    )
  }

  return (
    <div className="reconhecer" hidden={!visivel}>
      <section className="leitura" aria-labelledby="titulo-leitura" hidden={!emUso}>
        <h2 id="titulo-leitura" className="so-para-leitor">
          Letra reconhecida
        </h2>
        {painel()}
      </section>

      <section className="faixa" aria-labelledby="titulo-texto" hidden={!emUso}>
        <h2 id="titulo-texto" className="so-para-leitor">
          Texto escrito
        </h2>
        <Escrita texto={texto} entrando={reconhecida && { letra: reconhecida.letra, andamento }} />
        {/* o leitor de tela anuncia a palavra atual quando ela muda */}
        <p role="status" className="so-para-leitor">
          {texto.endsWith(' ') ? 'Espaço' : texto.split(' ').at(-1)}
        </p>
        <div className="controles">
          {/* aria-disabled, e não disabled: um botão que se desativa ao ser usado perde o foco do
              teclado. Sem efeito quando desativados: quem ignora a ação é a montagem e a voz. */}
          <div className="botoes">
            <button
              type="button"
              className="principal"
              onClick={() => voz.falar(texto)}
              aria-disabled={!voz.nome || !texto.trim()}
            >
              Falar
            </button>
            <BotaoCopiar texto={texto.trim()} />
            <button
              type="button"
              onClick={() => acionar({ tipo: 'espaco' })}
              aria-disabled={!texto || texto.endsWith(' ')}
            >
              Espaço
            </button>
            <button type="button" onClick={() => acionar({ tipo: 'apagar' })} aria-disabled={!texto}>
              Apagar
            </button>
            <button type="button" onClick={() => acionar({ tipo: 'limpar' })} aria-disabled={!texto}>
              Limpar
            </button>
          </div>
          <p className="dica">
            {voz.nome
              ? 'Para repetir uma letra, desfaça o sinal por um instante.'
              : 'Não há voz em português do Brasil instalada neste aparelho, então “Falar” fica desativado.'}
          </p>
        </div>
      </section>

      <Guia atual={reconhecida?.letra ?? null} conhecidas={metadados?.classes ?? null} />
    </div>
  )
}
