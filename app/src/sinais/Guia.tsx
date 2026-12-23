import { memo, useState } from 'react'
import type { Classe } from '../coleta/gravacao.ts'
import { separarAlfabeto } from '../reconhecimento/alfabeto.ts'
import Mao from './Mao.tsx'
import { LETRAS_DESENHADAS, SINAIS, type LetraDesenhada } from './sinais.ts'

interface Props {
  /** A letra que a câmera está reconhecendo agora. */
  atual: Classe | null
  /** As classes do modelo; null quando não há modelo. */
  conhecidas: readonly Classe[] | null
}

/** Mostra como fazer cada letra que o app reconhece. */
function Guia({ atual, conhecidas }: Props) {
  const [escolhida, setEscolhida] = useState<LetraDesenhada>('L')
  const [esquerda, setEsquerda] = useState(false)
  const { aindaNao, comMovimento } = separarAlfabeto(conhecidas)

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
        </p>
      </div>

      <ul className="tipos">
        {LETRAS_DESENHADAS.map((letra) => (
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
        {aindaNao.length > 0 && (
          <p>
            <b>{aindaNao.join(' ')}</b> Ainda não reconhece.
          </p>
        )}
        <p>
          <b>{comMovimento.join(' ')}</b> Têm movimento e ficam para a próxima versão.
        </p>
      </div>
    </section>
  )
}

// a leitura muda a cada quadro da câmera; isto aqui, quase nunca
export default memo(Guia)
