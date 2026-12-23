import { memo, useEffect, useRef, useState } from 'react'
import Animacao from './Animacao.tsx'
import { carregarExemplos } from './carregar.ts'
import type { Exemplo } from './exemplo.ts'

/** O exemplo que já aparece quando a lista entra na tela. */
const PRIMEIRO = 'ÁRVORE'

const escrever = (sinal: string) => (sinal === 'WHATSAPP' ? 'WhatsApp' : sinal.toLowerCase())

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

  const secaoRef = useRef<HTMLElement>(null)

  // só baixa os exemplos, e só começa a animação, quando a lista aparece na tela
  useEffect(() => {
    const vigia = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return
        vigia.disconnect()
        carregarExemplos().then(
          (baixados) => {
            setExemplos(baixados)
            setEscolhido((antes) => antes ?? (sinais.includes(PRIMEIRO) ? PRIMEIRO : sinais[0]))
          },
          () => {}, // sem o exemplo, fica o convite para escolher um sinal
        )
      },
      { threshold: 0.35 },
    )
    vigia.observe(secaoRef.current!)
    return () => vigia.disconnect()
  }, [sinais])

  function escolher(sinal: string) {
    setEscolhido(sinal)
    setErro(false)
    if (!exemplos) carregarExemplos().then(setExemplos, () => setErro(true))
  }

  const exemplo = escolhido && exemplos?.[escolhido]
  return (
    <section ref={secaoRef} className="guia vocabulario" id="sinais" aria-labelledby="titulo-sinais">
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
              {escrever(sinal)}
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
