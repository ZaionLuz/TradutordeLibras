import type { CSSProperties } from 'react'
import type { Classe } from '../coleta/gravacao.ts'
import Mao from './Mao.tsx'
import { temDesenho } from './sinais.ts'

/** Com mais letras que isto, as mãos somem e fica só o texto. */
const MAXIMO_COM_MAOS = 24

interface Props {
  texto: string
  /** A letra que está entrando e quanto do tempo já passou, de 0 a 1. */
  entrando: { letra: Classe; andamento: number } | null
}

/** O texto, com a mão de cada letra em cima dela. */
export default function Escrita({ texto, entrando }: Props) {
  const maos = texto.length <= MAXIMO_COM_MAOS
  const letra = entrando && entrando.andamento < 1 ? entrando.letra : null
  const palavras = texto.split(' ')

  // onde a próxima letra entra: a barra enche enquanto o sinal é mantido
  const proxima = (
    <span
      className="tipo proxima"
      style={{ '--andamento': letra ? entrando?.andamento : 0 } as CSSProperties}
    >
      {maos && letra && temDesenho(letra) && <Mao letra={letra} />}
      <b>{letra ?? ''}</b>
    </span>
  )

  return (
    <p className="texto" data-maos={maos}>
      <span className="so-para-leitor">{texto || 'Nenhuma letra escrita.'}</span>
      {/* o CSS usa o total de letras, com o lugar da próxima, para calcular o tamanho das mãos */}
      <span
        className="linha"
        aria-hidden="true"
        style={{ '--letras': maos ? texto.length + 1 : 1 } as CSSProperties}
      >
        {palavras.map((palavra, i) => (
          <span key={i} className="escrita">
            {[...palavra].map((escrita, j) => (
              <span key={j} className="tipo">
                {maos && temDesenho(escrita) && <Mao letra={escrita} />}
                <b>{escrita}</b>
              </span>
            ))}
            {i === palavras.length - 1 && proxima}
          </span>
        ))}
        {!texto && !letra && <span className="vazio">Segure um sinal e a letra aparece aqui.</span>}
      </span>
    </p>
  )
}
