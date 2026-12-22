import { describe, expect, it, vi } from 'vitest'
import type { Classe } from '../coleta/gravacao.ts'
import type { Ponto, Quadro } from '../maos/quadro.ts'
import { normalizar } from './normalizar.ts'
import { criarReconhecedor } from './reconhecedor.ts'

const pontos = Array.from({ length: 21 }, (_, i): Ponto => [0.4 + i / 100, 0.5 - i / 200, 0])
const quadro: Quadro = {
  largura: 640,
  altura: 480,
  mao: 'direita',
  confiancaDaMao: 0.99,
  pontos,
  pontosMundo: pontos,
}

/** O modelo só responde quando o teste manda, para dar para simular a demora. */
function montar() {
  const pedidos: {
    entrada: number[]
    responder: (probabilidades: number[]) => Promise<void>
    falhar: (erro: Error) => Promise<void>
  }[] = []
  const esperar = () => new Promise<void>((resolve) => setTimeout(resolve))
  const classes: Classe[] = ['A', 'B', 'nenhum']
  const aoLer = vi.fn()
  const aoFalhar = vi.fn()
  const reconhecedor = criarReconhecedor(
    {
      classes,
      limiar: 0.8,
      classificar: (entrada) =>
        new Promise<Float32Array>((resolve, reject) => {
          pedidos.push({
            entrada,
            responder: (probabilidades) => {
              resolve(Float32Array.from(probabilidades))
              return esperar()
            },
            falhar: (erro) => {
              reject(erro)
              return esperar()
            },
          })
        }),
    },
    aoLer,
    aoFalhar,
  )
  return { reconhecedor, pedidos, aoLer, aoFalhar }
}

describe('criarReconhecedor', () => {
  it('normaliza o quadro, pergunta ao modelo e entrega a leitura', async () => {
    const { reconhecedor, pedidos, aoLer } = montar()
    reconhecedor.receber(quadro)
    expect(pedidos[0].entrada).toEqual(normalizar(quadro))
    await pedidos[0].responder([0.05, 0.9, 0.05])
    expect(aoLer).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ tipo: 'letra', letra: 'B' }),
    )
  })

  it('descarta os quadros que chegam com o modelo ocupado', async () => {
    const { reconhecedor, pedidos } = montar()
    reconhecedor.receber(quadro)
    reconhecedor.receber(quadro)
    reconhecedor.receber(quadro)
    expect(pedidos).toHaveLength(1)
    await pedidos[0].responder([0.9, 0.05, 0.05])
    reconhecedor.receber(quadro)
    expect(pedidos).toHaveLength(2)
  })

  it('avisa na hora que a mão sumiu e ignora o resultado atrasado', async () => {
    const { reconhecedor, pedidos, aoLer } = montar()
    reconhecedor.receber(quadro)
    reconhecedor.receber(null)
    expect(aoLer).toHaveBeenCalledExactlyOnceWith({ tipo: 'sem-mao' })
    await pedidos[0].responder([0.9, 0.05, 0.05])
    expect(aoLer).toHaveBeenCalledTimes(1)
  })

  it('não entrega nada depois de parar', async () => {
    const { reconhecedor, pedidos, aoLer } = montar()
    reconhecedor.receber(quadro)
    reconhecedor.parar()
    await pedidos[0].responder([0.9, 0.05, 0.05])
    reconhecedor.receber(quadro)
    reconhecedor.receber(null)
    expect(aoLer).not.toHaveBeenCalled()
    expect(pedidos).toHaveLength(1)
  })

  it('avisa uma vez quando o modelo falha e para de tentar', async () => {
    const { reconhecedor, pedidos, aoFalhar } = montar()
    const erro = new Error('quebrou')
    reconhecedor.receber(quadro)
    await pedidos[0].falhar(erro)
    reconhecedor.receber(quadro)
    expect(aoFalhar).toHaveBeenCalledExactlyOnceWith(erro)
    expect(pedidos).toHaveLength(1)
  })
})
