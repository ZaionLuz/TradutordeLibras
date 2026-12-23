import { useEffect, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import BotaoCopiar from '../texto/BotaoCopiar.tsx'
import { useVoz } from '../voz/useVoz.ts'
import { carregarModeloDosSinais, type ModeloDosSinais } from './carregar.ts'
import GuiaDeSinais from './GuiaDeSinais.tsx'
import { criarLeitorDeSinais, type LeituraDeSinal } from './leitor.ts'
import type { Momento } from './trecho.ts'

const ESPERANDO: LeituraDeSinal = { tipo: 'esperando' }

const AVISOS: Record<Exclude<LeituraDeSinal['tipo'], 'sinal'>, { estado: string; dica: string }> = {
  esperando: { estado: 'Faça um sinal da lista', dica: 'Apareça da cabeça à cintura. Pare as mãos no fim.' },
  sinalizando: { estado: 'Lendo o sinal…', dica: 'Pare as mãos quando terminar.' },
  longo: { estado: 'Pare as mãos um instante', dica: 'Ele lê um sinal por vez, com uma pausa entre eles.' },
  'nao-reconhecido': { estado: 'Não reconhecido', dica: 'Escolha o sinal na lista e compare com o exemplo.' },
}

interface Props {
  ligada: boolean
  cameraPronta: boolean
  sinais: readonly string[]
  /** Os sinais já lidos. */
  frase: readonly string[]
  mudarFrase: Dispatch<SetStateAction<string[]>>
  /** A tela deixa aqui a função que recebe cada momento da câmera. */
  aoMomentoRef: RefObject<((momento: Momento) => void) | null>
}

/** A leitura de sinais inteiros: um por vez, de uma lista fechada. */
export default function Vocabulario(props: Props) {
  const { ligada, cameraPronta, sinais, frase, mudarFrase, aoMomentoRef } = props
  const [modelo, setModelo] = useState<ModeloDosSinais | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [leitura, setLeitura] = useState(ESPERANDO)
  const voz = useVoz()

  useEffect(() => {
    if (!ligada) return
    carregarModeloDosSinais().then(
      (carregado) => {
        setModelo(carregado)
        setErro(null)
      },
      (falha: Error) => setErro(`Não foi possível carregar o modelo dos sinais. ${falha.message}`),
    )
  }, [ligada])

  useEffect(() => {
    if (!cameraPronta || !modelo) return
    const leitor = criarLeitorDeSinais(
      modelo,
      (lida) => {
        setLeitura(lida)
        if (lida.tipo === 'sinal') mudarFrase((antes) => [...antes, lida.sinal])
      },
      (falha) => setErro(`O reconhecimento parou. ${falha}`),
    )
    aoMomentoRef.current = leitor.receber
    return () => {
      leitor.parar()
      aoMomentoRef.current = null
      setLeitura(ESPERANDO)
    }
  }, [cameraPronta, modelo, mudarFrase, aoMomentoRef])

  function painel() {
    if (erro) {
      return (
        <p role="alert" className="ressalva">
          {erro}
        </p>
      )
    }
    const lido = leitura.tipo === 'sinal' ? leitura : null
    let aviso = lido ? null : AVISOS[(leitura as Exclude<LeituraDeSinal, { sinal: string }>).tipo]
    if (!ligada) aviso = { estado: 'Ligue a câmera para continuar', dica: '' }
    else if (!cameraPronta || !modelo) aviso = { estado: 'Preparando o reconhecimento…', dica: '' }
    return (
      <>
        <div className="sinal-lido">
          <p className="estado" data-aceso={!aviso}>
            {aviso ? aviso.estado : lido!.sinal}
          </p>
          <p className="dica">{aviso ? aviso.dica : `Confiança: ${Math.floor(lido!.confianca * 100)}%`}</p>
        </div>
        <p className="dica provisorio">
          Só conhece os {sinais.length} sinais da lista e pode errar. <a href="#limites">Veja os limites</a>
        </p>
      </>
    )
  }

  const texto = frase.join(' ')
  return (
    <>
      <section className="leitura" aria-labelledby="titulo-leitura-de-sinais">
        <h2 id="titulo-leitura-de-sinais" className="so-para-leitor">
          Sinal reconhecido
        </h2>
        {painel()}
      </section>

      <section className="faixa" aria-labelledby="titulo-frase">
        <h2 id="titulo-frase" className="so-para-leitor">
          Sinais lidos
        </h2>
        {/* o que rola para fora é o começo: o último sinal fica sempre à vista */}
        <p className="texto frase">
          {frase.length ? (
            <span>{texto}</span>
          ) : (
            <span className="vazio">Os sinais lidos aparecem aqui, na ordem em que você fizer.</span>
          )}
        </p>
        <p role="status" className="so-para-leitor">
          {frase.at(-1)}
        </p>
        <div className="controles">
          <div className="botoes">
            <button
              type="button"
              className="principal"
              onClick={() => voz.falar(texto)}
              aria-disabled={!voz.nome || !frase.length}
            >
              Falar
            </button>
            <BotaoCopiar texto={texto} />
            <button type="button" onClick={() => mudarFrase(frase.slice(0, -1))} aria-disabled={!frase.length}>
              Apagar
            </button>
            <button type="button" onClick={() => mudarFrase([])} aria-disabled={!frase.length}>
              Limpar
            </button>
          </div>
          <p className="dica">
            {voz.nome
              ? 'São palavras soltas: ele não traduz a frase.'
              : 'Não há voz em português do Brasil instalada neste aparelho, então “Falar” fica desativado.'}
          </p>
        </div>
      </section>

      <GuiaDeSinais sinais={sinais} atual={leitura.tipo === 'sinal' ? leitura.sinal : null} />
    </>
  )
}
