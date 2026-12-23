import type { CSSProperties } from 'react'
import type { Modo } from './App.tsx'
import { desenhar } from './sinais/desenho.ts'
import Mao from './sinais/Mao.tsx'
import { SINAIS } from './sinais/sinais.ts'

const PALAVRA = ['L', 'I', 'B', 'R', 'A', 'S'] as const

/** Onde o pulso fica na largura do desenho: a letra vai embaixo dele, e não do meio da caixa. */
function posicaoDoPulso(letra: (typeof PALAVRA)[number]) {
  const { x, largura } = desenhar(SINAIS[letra]).caixa
  return `${((-x / largura) * 100).toFixed(1)}%`
}

interface Props {
  /** Falso quando não há modelo dos sinais: a tela só oferece as letras. */
  comSinais: boolean
  aoLigar: (modo: Modo) => void
}

/** A primeira tela, antes de ligar a câmera. */
export default function Abertura({ comSinais, aoLigar }: Props) {
  return (
    <section className="abertura" aria-labelledby="titulo">
      <h1 id="titulo">Soletre com a mão.</h1>
      <div className="convite">
        <p>
          {comSinais
            ? 'Faça uma letra do alfabeto manual ou um sinal de Libras para a câmera. O app escreve e fala.'
            : 'Faça uma letra do alfabeto manual de Libras para a câmera. O app escreve e fala.'}
        </p>
        <div className="botoes">
          <button type="button" className="principal" onClick={() => aoLigar('letras')}>
            Ler letras
          </button>
          {comSinais && (
            <button type="button" onClick={() => aoLigar('sinais')}>
              Ler sinais
            </button>
          )}
          <button type="button" onClick={() => aoLigar('praticar')}>
            Praticar
          </button>
        </div>
        <p className="dica">
          A câmera liga quando você escolhe. A imagem fica no seu navegador: nada é enviado nem gravado.
        </p>
      </div>
      <div className="palavra" role="img" aria-label="LIBRAS, escrito com seis sinais do alfabeto manual">
        {PALAVRA.map((letra, i) => (
          <div key={letra} style={{ '--ordem': i, '--pulso': posicaoDoPulso(letra) } as CSSProperties}>
            <Mao letra={letra} mostrar="mao-e-pontos" />
            <b>{letra}</b>
          </div>
        ))}
      </div>
    </section>
  )
}
