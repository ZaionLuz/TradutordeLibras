import { memo, useState } from 'react'
import type { Classe } from '../coleta/gravacao.ts'
import { ALFABETO, quemLe, type Leitor, type Letra } from '../reconhecimento/alfabeto.ts'
import Mao from './Mao.tsx'
import { SINAIS } from './sinais.ts'

/** O que avisar sobre a letra escolhida. */
const NOTAS: Partial<Record<Leitor, string>> = {
  movimento: 'Comece e termine com a mão parada.',
  ninguem: 'O modelo atual ainda não reconhece esta letra.',
}
/** O J começa com a mão do I e o substitui: sem soltar entre os dois, "beijo" viraria "bejo". */
const NOTA_DO_J = ' Em “beijo”, desfaça o sinal entre o I e o J.'

interface Props {
  /** A letra que a câmera está reconhecendo agora. */
  atual: Letra | null
  /** As classes do modelo; null quando não há modelo. */
  conhecidas: readonly Classe[] | null
}

/** Mostra como fazer cada letra do alfabeto. */
function Guia({ atual, conhecidas }: Props) {
  const [escolhida, setEscolhida] = useState<Letra>('L')
  const [esquerda, setEsquerda] = useState(false)
  const nota = NOTAS[quemLe(escolhida, conhecidas)]
  const semMedida = ALFABETO.filter((letra) => ['regra', 'movimento'].includes(quemLe(letra, conhecidas)))

  const lado = (paraEsquerda: boolean, nome: string) => (
    <button type="button" aria-pressed={esquerda === paraEsquerda} onClick={() => setEsquerda(paraEsquerda)}>
      {nome}
    </button>
  )

  return (
    <section className="guia" id="alfabeto" aria-labelledby="titulo-alfabeto">
      <h2 id="titulo-alfabeto">Como fazer cada letra</h2>
      <div className="lados" role="group" aria-label="Qual mão mostrar no desenho">
        {lado(false, 'Mão direita')}
        {lado(true, 'Mão esquerda')}
      </div>

      <div className="modelo" aria-live="polite">
        <Mao letra={escolhida} esquerda={esquerda} />
        <p>
          <b>{escolhida}</b> <span>{SINAIS[escolhida].comoFazer}</span>
          {nota && (
            <small>
              {nota}
              {escolhida === 'J' && NOTA_DO_J}
            </small>
          )}
        </p>
      </div>

      <ul className="tipos">
        {ALFABETO.map((letra) => (
          <li key={letra}>
            <button
              type="button"
              aria-pressed={letra === escolhida}
              data-atual={letra === atual}
              onClick={() => setEscolhida(letra)}
            >
              <Mao letra={letra} esquerda={esquerda} />
              {letra}
            </button>
          </li>
        ))}
      </ul>

      <div className="faltam">
        <p className="dica">A câmera funciona como um espelho: copie o desenho do jeito que você o vê.</p>
        <p>
          <b>{semMedida.join(' ')}</b> São letras novas: ainda não medimos quanto o app acerta nelas.
        </p>
      </div>
    </section>
  )
}

// a leitura muda a cada quadro da câmera; isto aqui, quase nunca
export default memo(Guia)
