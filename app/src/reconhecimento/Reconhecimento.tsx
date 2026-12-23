import { useEffect, useReducer, useState, type RefObject } from 'react'
import type { Quadro } from '../maos/quadro.ts'
import { carregarModelo, type Modelo } from '../modelo/carregar.ts'
import type { Leitura } from '../modelo/interpretar.ts'
import { criarReconhecedor } from '../modelo/reconhecedor.ts'
import { montar, MONTAGEM_VAZIA, progresso } from '../texto/montagem.ts'
import { useVoz } from '../voz/useVoz.ts'
import Alfabeto from './Alfabeto.tsx'

const SEM_MAO: Leitura = { tipo: 'sem-mao' }

const AVISOS = {
  'sem-mao': 'Nenhuma mão na imagem',
  nenhum: 'Nenhum sinal',
  'nao-reconhecido': 'Não reconhecido',
}

interface Props {
  visivel: boolean
  ligada: boolean
  cameraPronta: boolean
  /** A tela deixa aqui a função que recebe cada quadro da câmera. */
  aoQuadroRef: RefObject<((quadro: Quadro | null) => void) | null>
}

export default function Reconhecimento({ visivel, ligada, cameraPronta, aoQuadroRef }: Props) {
  // undefined: ainda não carregou; null: não há modelo treinado
  const [modelo, setModelo] = useState<Modelo | null | undefined>(undefined)
  const [erro, setErro] = useState<string | null>(null)
  const [leitura, setLeitura] = useState(SEM_MAO)
  const [montagem, acionar] = useReducer(montar, MONTAGEM_VAZIA)
  const { texto } = montagem
  const voz = useVoz()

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

  const reconhecida = reconhecendo && leitura.tipo === 'letra' ? leitura : null
  const andamento = reconhecida ? progresso(montagem, reconhecida.letra) : 0

  function cartao() {
    if (erro) {
      return (
        <p role="alert" className="ressalva">
          {erro}
        </p>
      )
    }
    if (modelo === undefined) {
      return <p>{ligada ? 'Carregando o modelo…' : 'Ligue a câmera para reconhecer as letras.'}</p>
    }
    if (modelo === null) {
      return (
        <p className="ressalva">
          Ainda não há um modelo treinado, então o app mostra só os pontos da mão. Para treinar, grave
          amostras em “Coletar amostras” e siga o arquivo treino/README.md.
        </p>
      )
    }
    const duvida = reconhecendo && leitura.tipo === 'nao-reconhecido'
    return (
      <>
        {modelo.aviso && <p className="ressalva">Atenção: {modelo.aviso}</p>}
        {/* sem aria-live: a leitura muda o tempo todo e atrapalharia o leitor de tela */}
        <div className="leitura">
          <p className="ficha" data-acesa={reconhecida !== null} aria-hidden={!reconhecida}>
            {reconhecida ? reconhecida.letra : duvida ? '?' : ''}
          </p>
          <div className="detalhes">
            {reconhecida ? (
              <>
                <p className="estado">Confiança: {Math.floor(reconhecida.confianca * 100)}%</p>
                <progress value={andamento} aria-label="Tempo até a letra entrar no texto" />
                {/* a legenda separa a barra (tempo) da confiança */}
                <p className="dica">{andamento < 1 ? 'Segure para escrever.' : 'Letra escrita.'}</p>
              </>
            ) : (
              <p className="estado">
                {!reconhecendo || leitura.tipo === 'letra'
                  ? 'Ligue a câmera para reconhecer.'
                  : AVISOS[leitura.tipo]}
              </p>
            )}
          </div>
        </div>
      </>
    )
  }

  return (
    <section className="reconhecimento" aria-labelledby="titulo-reconhecimento" hidden={!visivel}>
      <h2 id="titulo-reconhecimento" className="so-para-leitor">
        Reconhecer
      </h2>
      {cartao()}

      <h3>Texto</h3>
      <p className="texto">
        {texto || <span className="vazio">As letras aparecem aqui.</span>}
        {texto && <span className="cursor" aria-hidden="true" />}
      </p>
      {/* o leitor de tela anuncia a palavra atual quando ela muda */}
      <p role="status" className="so-para-leitor">
        {texto.endsWith(' ') ? 'Espaço' : texto.split(' ').at(-1)}
      </p>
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
        Segure o sinal por cerca de 1 segundo. Para repetir uma letra, desfaça o sinal por um
        instante.
      </p>
      <p className="dica">
        {voz.nome
          ? `Voz: ${voz.nome}, instalada neste computador.`
          : 'Não há voz em português do Brasil instalada neste computador, então “Falar” fica desativado. No Windows, as vozes são instaladas em Configurações > Hora e idioma > Fala.'}
      </p>

      <Alfabeto atual={reconhecida?.letra ?? null} conhecidas={modelo?.classes ?? null} />
    </section>
  )
}
