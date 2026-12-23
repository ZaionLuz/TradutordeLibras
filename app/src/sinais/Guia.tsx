import { memo, useState } from 'react'
import type { Classe } from '../coleta/gravacao.ts'
import { ALFABETO, quemLe, type Leitor, type Letra } from '../reconhecimento/alfabeto.ts'
import Mao from './Mao.tsx'
import { SINAIS } from './sinais.ts'

/** O que avisar sobre a letra escolhida. As do modelo foram medidas em fotos de mãos reais. */
const NOTAS: Partial<Record<Leitor, string>> = {
  regra: 'Letra nova: ainda não foi testada com mãos reais.',
  movimento: 'Tem movimento: o app ainda não lê.',
  ninguem: 'O modelo atual ainda não reconhece esta letra.',
}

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
  const lidasPor = (leitor: Leitor) => ALFABETO.filter((letra) => quemLe(letra, conhecidas) === leitor).join(' ')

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
          {nota && <small>{nota}</small>}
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
          <b>{lidasPor('regra')}</b> São novas: ainda não foram testadas com mãos reais.
        </p>
        <p>
          <b>{lidasPor('movimento')}</b> Têm movimento e ficam para a próxima versão.
        </p>
      </div>
    </section>
  )
}

// a leitura muda a cada quadro da câmera; isto aqui, quase nunca
export default memo(Guia)
