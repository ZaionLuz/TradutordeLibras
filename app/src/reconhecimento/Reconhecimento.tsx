import { useEffect, useReducer, useState, type RefObject } from 'react'
import { CLASSES, SEM_SINAL } from '../coleta/gravacao.ts'
import type { Quadro } from '../maos/quadro.ts'
import { carregarModelo, type Modelo } from '../modelo/carregar.ts'
import type { Leitura } from '../modelo/interpretar.ts'
import { criarReconhecedor } from '../modelo/reconhecedor.ts'
import { montar, MONTAGEM_VAZIA, progresso } from '../texto/montagem.ts'
import { useVoz } from '../voz/useVoz.ts'

const SEM_MAO: Leitura = { tipo: 'sem-mao' }
const TOTAL_DE_LETRAS = CLASSES.length - 1 // a última classe é "nenhum sinal"

const AVISOS = {
  'sem-mao': 'Nenhuma mão na imagem',
  nenhum: 'Nenhum sinal',
  'nao-reconhecido': 'Não reconhecido',
}

interface Props {
  visivel: boolean
  cameraPronta: boolean
  /** A tela deixa aqui a função que recebe cada quadro da câmera. */
  aoQuadroRef: RefObject<((quadro: Quadro | null) => void) | null>
}

export default function Reconhecimento({ visivel, cameraPronta, aoQuadroRef }: Props) {
  // undefined: carregando; null: não há modelo treinado
  const [modelo, setModelo] = useState<Modelo | null | undefined>(undefined)
  const [erro, setErro] = useState<string | null>(null)
  const [leitura, setLeitura] = useState(SEM_MAO)
  const [montagem, acionar] = useReducer(montar, MONTAGEM_VAZIA)
  const { texto } = montagem
  const voz = useVoz()

  useEffect(() => {
    carregarModelo().then(setModelo, (falha: Error) =>
      setErro(`Não foi possível carregar o modelo. ${falha.message}`),
    )
  }, [])

  const reconhecendo = visivel && cameraPronta
  useEffect(() => {
    if (!reconhecendo || !modelo) return
    const reconhecedor = criarReconhecedor(
      modelo,
      (lida) => {
        setLeitura(lida)
        const letra = lida.tipo === 'letra' ? lida.letra : null
        acionar({ tipo: 'leitura', letra, agora: performance.now() })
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
  }, [reconhecendo, modelo, aoQuadroRef])

  function reconhecido() {
    if (erro) return <p role="alert">{erro}</p>
    if (modelo === undefined) return <p>Carregando o modelo…</p>
    if (modelo === null) {
      return (
        <p>
          Ainda não há um modelo treinado, então o app mostra só os pontos da mão. Para treinar, grave
          amostras em “Coletar amostras” e siga o arquivo treino/README.md.
        </p>
      )
    }
    const letras = modelo.classes.filter((classe) => classe !== SEM_SINAL)
    return (
      <>
        {modelo.aviso && <p className="ressalva">Atenção: {modelo.aviso}</p>}
        {letras.length < TOTAL_DE_LETRAS && (
          <p className="ressalva">Este modelo conhece só estas letras: {letras.join(', ')}.</p>
        )}
        {/* sem aria-live: a leitura muda o tempo todo e atrapalharia o leitor de tela */}
        <div className="leitura">
          {!reconhecendo ? (
            <p>Ligue a câmera para reconhecer.</p>
          ) : leitura.tipo === 'letra' ? (
            <>
              <p className="letra">{leitura.letra}</p>
              <p>Confiança: {Math.floor(leitura.confianca * 100)}%</p>
              <progress value={progresso(montagem)} aria-label="Tempo até a letra entrar no texto" />
            </>
          ) : (
            <p className="sem-letra">{AVISOS[leitura.tipo]}</p>
          )}
        </div>
      </>
    )
  }

  return (
    <section className="reconhecimento" aria-labelledby="titulo-reconhecimento" hidden={!visivel}>
      <h2 id="titulo-reconhecimento">Reconhecer</h2>
      {reconhecido()}

      <h3>Texto</h3>
      <p className="texto">
        {texto || <span className="vazio">As letras aparecem aqui.</span>}
        {texto && <span className="cursor" aria-hidden="true" />}
      </p>
      {/* o leitor de tela anuncia a palavra atual quando ela muda */}
      <p role="status" className="so-para-leitor">
        {texto.endsWith(' ') ? 'Espaço' : texto.split(' ').at(-1)}
      </p>
      <div className="botoes">
        <button type="button" onClick={() => voz.falar(texto)} disabled={!voz.nome || !texto.trim()}>
          Falar
        </button>
        <button
          type="button"
          onClick={() => acionar({ tipo: 'espaco' })}
          disabled={!texto || texto.endsWith(' ')}
        >
          Espaço
        </button>
        <button type="button" onClick={() => acionar({ tipo: 'apagar' })} disabled={!texto}>
          Apagar
        </button>
        <button type="button" onClick={() => acionar({ tipo: 'limpar' })} disabled={!texto}>
          Limpar
        </button>
      </div>
      <p className="dica">
        Segure o sinal por cerca de 1 segundo. Para repetir uma letra, desfaça o sinal por um
        instante.
      </p>
      <p className="dica">
        {voz.nome
          ? `Voz: ${voz.nome}, instalada neste computador.`
          : 'Não há voz em português do Brasil instalada neste computador, então “Falar” fica desativado. No Windows, as vozes são instaladas em Configurações > Hora e idioma > Fala.'}
      </p>
    </section>
  )
}
