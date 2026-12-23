import type { CSSProperties } from 'react'
import { desenhar } from './sinais/desenho.ts'
import Mao from './sinais/Mao.tsx'
import { SINAIS } from './sinais/sinais.ts'

const PALAVRA = ['L', 'I', 'B', 'R', 'A', 'S'] as const

/** Onde o pulso fica na largura do desenho: a letra vai embaixo dele, e não do meio da caixa. */
function posicaoDoPulso(letra: (typeof PALAVRA)[number]) {
  const { x, largura } = desenhar(SINAIS[letra]).caixa
  return `${((-x / largura) * 100).toFixed(1)}%`
}

/** A primeira tela, antes de ligar a câmera. */
export default function Abertura({ aoLigar }: { aoLigar: () => void }) {
  return (
    <section className="abertura" aria-labelledby="titulo">
      <h1 id="titulo">Soletre com a mão.</h1>
      <div className="convite">
        <p>
          Faça uma letra do alfabeto manual de Libras para a câmera. Ela vira texto, e o texto vira
          voz.
        </p>
        <button type="button" className="principal" onClick={aoLigar}>
          Ligar câmera
        </button>
        <p className="dica">A imagem fica no seu navegador. Nada é enviado nem gravado.</p>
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
