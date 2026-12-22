import type { Classe } from '../coleta/gravacao.ts'
import { ALFABETO, estadoDaLetra, type Estado } from './alfabeto.ts'

const DESCRICOES: Record<Estado, string> = {
  atual: ', reconhecida agora',
  normal: '',
  desconhecida: ', o modelo não conhece',
  movimento: ', com movimento, fora desta versão',
}

interface Props {
  atual: Classe | null
  /** As classes do modelo; null quando não há modelo. */
  conhecidas: readonly Classe[] | null
}

/** As 27 letras: o que a versão 1 cobre, o que o modelo aprendeu e a letra reconhecida agora. */
export default function Alfabeto({ atual, conhecidas }: Props) {
  const letras = ALFABETO.map((letra) => ({ letra, estado: estadoDaLetra(letra, atual, conhecidas) }))
  return (
    <>
      <ul className="alfabeto" aria-label="Letras do alfabeto manual">
        {letras.map(({ letra, estado }) => (
          <li key={letra} data-estado={estado}>
            {letra}
            <span className="so-para-leitor">{DESCRICOES[estado]}</span>
          </li>
        ))}
      </ul>
      <p className="dica">
        Tracejadas: letras com movimento, que ficam para a versão 2.
        {letras.some(({ estado }) => estado === 'desconhecida') &&
          ' Apagadas: este modelo ainda não aprendeu.'}
      </p>
    </>
  )
}
