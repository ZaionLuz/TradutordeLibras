import { memo } from 'react'
import Mao from './sinais/Mao.tsx'

interface Props {
  /** A ressalva que o treino gravou junto do modelo. */
  aviso: string | null
}

/** O caminho da imagem até a letra e o que o app ainda não faz. */
function Sobre({ aviso }: Props) {
  return (
    <>
      <section className="caminho" id="como-funciona" aria-labelledby="titulo-caminho">
        <h2 id="titulo-caminho">Da câmera à letra</h2>
        <ol>
          <li>
            <div className="quadro">
              <Mao letra="L" />
            </div>
            <h3>A câmera vê a mão</h3>
            <p>Cada imagem é analisada na hora, no seu aparelho, e descartada em seguida.</p>
          </li>
          <li>
            <div className="quadro">
              <Mao letra="L" mostrar="mao-e-pontos" />
            </div>
            <h3>O detector marca 21 pontos</h3>
            <p>O MediaPipe, do Google, acha o pulso, as juntas e as pontas dos dedos.</p>
          </li>
          <li>
            <div className="quadro">
              <Mao letra="L" mostrar="pontos" />
            </div>
            <h3>Os pontos viram medidas</h3>
            <p>
              Tudo é medido a partir do pulso e do tamanho da mão. Assim, não importa se ela está
              perto ou longe.
            </p>
          </li>
          <li>
            <div className="quadro">
              <span className="ficha">L</span>
            </div>
            <h3>As medidas viram uma letra</h3>
            <p>
              Uma rede neural, treinada para este projeto, lê as letras que têm fotos de treino. As
              outras seguem regras: que dedos estão esticados e que caminho a mão faz.
            </p>
          </li>
        </ol>
      </section>

      <section className="limites" id="limites" aria-labelledby="titulo-limites">
        <h2 id="titulo-limites">O que ele não faz</h2>
        <div>
          <h3>Não traduz Libras</h3>
          <p>
            Libras é uma língua, com gramática própria. Este app lê só letras soltas do alfabeto
            manual, que serve para soletrar nomes e palavras sem sinal.
          </p>
        </div>
        <div>
          <h3>Pode errar com a sua mão</h3>
          <p>{aviso ?? 'O modelo ainda não foi avaliado com muitas pessoas.'}</p>
        </div>
      </section>
    </>
  )
}

// a leitura muda a cada quadro da câmera; isto aqui, quase nunca
export default memo(Sobre)
