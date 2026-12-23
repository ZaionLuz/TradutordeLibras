import { memo, useState } from 'react'
import Animacao from './Animacao.tsx'
import { carregarExemplos } from './carregar.ts'
import type { Exemplo } from './exemplo.ts'

interface Props {
  sinais: readonly string[]
  /** O último sinal que a câmera reconheceu. */
  atual: string | null
}

/** A lista fechada dos sinais que o app conhece, com um exemplo gravado de cada um. */
function GuiaDeSinais({ sinais, atual }: Props) {
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [exemplos, setExemplos] = useState<Record<string, Exemplo> | null>(null)
  const [erro, setErro] = useState(false)

  function escolher(sinal: string) {
    setEscolhido(sinal)
    setErro(false)
    // os exemplos só são baixados quando alguém pede o primeiro
    if (!exemplos) carregarExemplos().then(setExemplos, () => setErro(true))
  }

  const exemplo = escolhido && exemplos?.[escolhido]
  return (
    <section className="guia vocabulario" id="sinais" aria-labelledby="titulo-sinais">
      <h2 id="titulo-sinais">Os {sinais.length} sinais que ele conhece</h2>

      <div className="modelo">
        {exemplo ? (
          <Animacao key={escolhido} sinal={escolhido} exemplo={exemplo} />
        ) : (
          <p role={erro ? 'alert' : undefined}>
            {erro
              ? 'Não foi possível baixar os exemplos. Confira a internet e escolha o sinal de novo.'
              : escolhido
                ? 'Baixando o exemplo…'
                : 'Escolha um sinal para ver como se faz.'}
          </p>
        )}
      </div>

      <ul className="palavras">
        {sinais.map((sinal) => (
          <li key={sinal}>
            <button
              type="button"
              aria-pressed={sinal === escolhido}
              data-atual={sinal === atual}
              onClick={() => escolher(sinal)}
            >
              {sinal.toLowerCase()}
            </button>
          </li>
        ))}
      </ul>

      <div className="faltam">
        <p className="dica">
          Cada exemplo é uma gravação de uma pessoa do conjunto LIBRAS-EQT-UECE. Um sinal pode mudar de
          uma região para outra.
        </p>
      </div>
    </section>
  )
}

// a leitura muda o tempo todo; a lista, quase nunca
export default memo(GuiaDeSinais)
