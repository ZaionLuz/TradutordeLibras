import { useEffect, useState, type RefObject } from 'react'
import { CLASSES, SEM_SINAL } from '../coleta/gravacao.ts'
import type { Quadro } from '../maos/quadro.ts'
import { carregarModelo, type Modelo } from '../modelo/carregar.ts'
import type { Leitura } from '../modelo/interpretar.ts'
import { criarReconhecedor } from '../modelo/reconhecedor.ts'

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

  useEffect(() => {
    carregarModelo().then(setModelo, (falha: Error) =>
      setErro(`Não foi possível carregar o modelo. ${falha.message}`),
    )
  }, [])

  const reconhecendo = visivel && cameraPronta
  useEffect(() => {
    if (!reconhecendo || !modelo) return
    const reconhecedor = criarReconhecedor(modelo, setLeitura, (falha) =>
      setErro(`O reconhecimento parou. ${falha}`),
    )
    aoQuadroRef.current = reconhecedor.receber
    return () => {
      reconhecedor.parar()
      aoQuadroRef.current = null
      // com a câmera desligada não chega um quadro "sem mão"
      setLeitura(SEM_MAO)
    }
  }, [reconhecendo, modelo, aoQuadroRef])

  function conteudo() {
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
      {conteudo()}
    </section>
  )
}
