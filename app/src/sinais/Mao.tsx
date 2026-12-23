import { memo } from 'react'
import { LIGACOES } from '../maos/ligacoes.ts'
import { desenhar, GROSSURA_DA_PALMA, VAO } from './desenho.ts'
import { SINAIS, type LetraDesenhada } from './sinais.ts'

interface Props {
  letra: LetraDesenhada
  /** O que mostrar: a mão, a mão com os 21 pontos do detector ou só os pontos. */
  mostrar?: 'mao' | 'mao-e-pontos' | 'pontos'
  esquerda?: boolean
}

/** Um sinal desenhado. As cores vêm do CSS: --tinta (a mão) e --fundo (o vão entre os dedos). */
function Mao({ letra, mostrar = 'mao', esquerda = false }: Props) {
  const { pontos } = SINAIS[letra]
  const { caixa, braco, palma, dedos } = desenhar(SINAIS[letra])
  return (
    <svg
      className="mao"
      viewBox={`${caixa.x} ${caixa.y} ${caixa.largura} ${caixa.altura}`}
      aria-hidden="true"
    >
      {/* espelha dentro da própria caixa */}
      <g transform={esquerda ? `matrix(-1 0 0 1 ${2 * caixa.x + caixa.largura} 0)` : undefined}>
        {mostrar !== 'pontos' && (
          <>
            <path className="pele" d={braco} />
            <path className="pele palma" d={palma} strokeWidth={GROSSURA_DA_PALMA} />
            {dedos.map(({ nome, grossura, d, vao, ponta }) => (
              <g key={nome}>
                <path className="vao" d={vao} strokeWidth={grossura + 2 * VAO} />
                <circle className="vao" cx={ponta[0]} cy={-ponta[1]} r={grossura / 2 + VAO} />
                <path className="dedo" d={d} strokeWidth={grossura} />
              </g>
            ))}
          </>
        )}
        {mostrar !== 'mao' && (
          <g className="pontos">
            {LIGACOES.map(({ start, end }) => (
              <line
                key={`${start}-${end}`}
                x1={pontos[start][0]}
                y1={-pontos[start][1]}
                x2={pontos[end][0]}
                y2={-pontos[end][1]}
              />
            ))}
            {pontos.map(([x, y], i) => (
              <circle key={i} cx={x} cy={-y} r={0.055} />
            ))}
          </g>
        )}
      </g>
    </svg>
  )
}

// a leitura muda a cada quadro da câmera; isto aqui, quase nunca
export default memo(Mao)
