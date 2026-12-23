import { memo, useEffect, useState } from 'react'
import { carregarMetadados } from './modelo/carregar.ts'
import Mao from './sinais/Mao.tsx'
import type { MetadadosDosSinais } from './vocabulario/metadados.ts'

interface Props {
  /** Null quando o app só lê letras. */
  sinais: MetadadosDosSinais | null
}

const emCem = (parte: number) => `${Math.round(parte * 100)}%`

/** O caminho da imagem até a letra e o que o app ainda não faz. */
function Sobre({ sinais }: Props) {
  // a ressalva que o treino gravou junto do modelo das letras
  const [aviso, setAviso] = useState<string | null>(null)
  useEffect(() => {
    // se falhar aqui, o erro aparece ao ligar a câmera
    carregarMetadados().then((metadados) => setAviso(metadados?.aviso ?? null), () => {})
  }, [])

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
              {sinais && ' Outra rede lê os sinais: ela recebe o movimento inteiro das duas mãos.'}
            </p>
          </li>
        </ol>
      </section>

      <section className="limites" id="limites" aria-labelledby="titulo-limites">
        <h2 id="titulo-limites">O que ele não faz</h2>
        <div>
          <h3>Não traduz Libras</h3>
          <p>
            Libras é uma língua, com gramática própria, e usa também o rosto e o corpo. Este app lê
            letras soltas do alfabeto manual
            {sinais ? ` e ${sinais.sinais.length} sinais, um de cada vez. Não entende frases.` : '.'}
          </p>
        </div>
        {sinais && (
          <div>
            <h3>Deixa passar parte dos sinais</h3>
            <p>
              Em gravações de pessoas que ele não conhecia, escreveu o sinal certo em{' '}
              {emCem(sinais.medido.certos)} das vezes e não respondeu em {emCem(sinais.medido.semResposta)}.
              Também tomou {emCem(sinais.medido.desconhecidosAceitos)} dos sinais fora da lista por um
              conhecido. Com a câmera do site, isso ainda não foi medido.
            </p>
          </div>
        )}
        <div>
          <h3>Pode errar as letras da sua mão</h3>
          <p>{aviso ?? 'O modelo ainda não foi avaliado com muitas pessoas.'}</p>
        </div>
      </section>
    </>
  )
}

// a leitura muda a cada quadro da câmera; isto aqui, quase nunca
export default memo(Sobre)
