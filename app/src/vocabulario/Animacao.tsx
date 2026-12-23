import { useEffect, useMemo, useState } from 'react'
import { LIGACOES } from '../maos/ligacoes.ts'
import { enquadrar, type Exemplo } from './exemplo.ts'

const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** O descanso entre uma vez e outra, quando a animação se repete. */
const DESCANSO_MS = 1200

interface Props {
  sinal: string
  exemplo: Exemplo
  /** Toca de novo sozinha, para quem está longe do teclado. */
  repetir?: boolean
}

/** Mostra a gravação de um sinal, só com pontos e linhas, espelhada como a câmera. */
export default function Animacao({ sinal, exemplo, repetir = false }: Props) {
  const { quadros, fps, ombros, cabeca } = exemplo
  // quem evita movimento começa com a animação parada no meio do sinal e decide se toca
  const [quadro, setQuadro] = useState(semMovimento() ? quadros.length >> 1 : 0)
  const [vez, setVez] = useState(semMovimento() ? 0 : 1)
  const [acabou, setAcabou] = useState(false)
  const { x, y, largura, altura } = useMemo(() => enquadrar(exemplo), [exemplo])

  useEffect(() => {
    if (!vez) return
    const comeco = performance.now()
    let pedido = requestAnimationFrame(function andar(agora) {
      const atual = Math.min(Math.floor(((agora - comeco) / 1000) * fps), quadros.length - 1)
      setQuadro(Math.max(atual, 0))
      setAcabou(atual === quadros.length - 1)
      if (atual < quadros.length - 1) pedido = requestAnimationFrame(andar)
    })
    return () => cancelAnimationFrame(pedido)
  }, [vez, fps, quadros])

  useEffect(() => {
    if (!repetir || !acabou) return
    const espera = setTimeout(() => setVez((antes) => antes + 1), DESCANSO_MS)
    return () => clearTimeout(espera)
  }, [repetir, acabou])

  return (
    <div className="animacao">
      <svg
        viewBox={`${-x - largura} ${y} ${largura} ${altura}`}
        role="img"
        aria-label={`Uma pessoa faz o sinal ${sinal}, desenhada com pontos e linhas`}
      >
        <g transform="scale(-1 1)">
          <g className="corpo">
            <ellipse cx={cabeca[0]} cy={cabeca[1]} rx={cabeca[2]} ry={cabeca[2] * 1.25} />
            <line x1={cabeca[0]} y1={cabeca[1]} x2="0" y2="0" />
            <path d={`M${ombros[0]} L${ombros[1]} V${y + altura + 40} H${ombros[0][0]} Z`} />
          </g>
          {quadros[quadro].map(
            (mao, lado) =>
              mao && (
                <g key={lado} className="pontos">
                  {LIGACOES.map(({ start, end }) => (
                    <line
                      key={`${start}-${end}`}
                      x1={mao[2 * start]}
                      y1={mao[2 * start + 1]}
                      x2={mao[2 * end]}
                      y2={mao[2 * end + 1]}
                    />
                  ))}
                  {Array.from({ length: 21 }, (_, k) => (
                    <circle key={k} cx={mao[2 * k]} cy={mao[2 * k + 1]} r="1.9" />
                  ))}
                </g>
              ),
          )}
        </g>
      </svg>
      <button type="button" onClick={() => setVez(vez + 1)}>
        {vez ? 'Ver de novo' : 'Ver o movimento'}
      </button>
    </div>
  )
}
