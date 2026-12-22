import type { Lado, Ponto } from '../maos/quadro.ts'

/** Mude quando a conta mudar: um modelo treinado só vale para a mesma versão. */
export const VERSAO_DA_NORMALIZACAO = 1

const PULSO = 0
const BASE_DO_DEDO_MEDIO = 9

interface Entrada {
  pontos: Ponto[]
  largura: number
  altura: number
  mao: Lado
}

/**
 * Transforma os 21 pontos nos 63 números que o modelo recebe.
 * Precisa dar o mesmo resultado que treino/normalizar.py (casos em fixtures/normalizacao.json).
 */
export function normalizar({ pontos, largura, altura, mao }: Entrada): number[] {
  const [pulsoX, pulsoY, pulsoZ] = pontos[PULSO]
  const espelho = mao === 'esquerda' ? -1 : 1
  // pixels (z na mesma escala de x), pulso na origem e mão esquerda espelhada
  const relativos = pontos.map(([x, y, z]) => [
    (x - pulsoX) * largura * espelho,
    (y - pulsoY) * altura,
    (z - pulsoZ) * largura,
  ])
  // escala da mão: distância do pulso à base do dedo médio
  const escala = Math.hypot(...relativos[BASE_DO_DEDO_MEDIO]) || 1
  return relativos.flatMap((ponto) => ponto.map((valor) => valor / escala))
}
