import { describe, expect, it, vi } from 'vitest'
import type { Classe } from '../coleta/gravacao.ts'
import type { Ponto, Quadro } from '../maos/quadro.ts'
import { naPosicao } from '../sinais/desenho.ts'
import { SINAIS } from '../sinais/sinais.ts'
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

/** A câmera vendo o desenho de uma letra, `subiu` tamanhos de mão acima. */
function quadroDe(letra: keyof typeof SINAIS, subiu = 0): Quadro {
  const vistos = naPosicao(SINAIS[letra]).map(([x, y]): Ponto => [0.5 - x / 8, 0.6 - (y + subiu) / 6, 0])
  return { ...quadro, pontos: vistos }
}

/** O modelo só responde quando o teste manda, para dar para simular a demora. */
function montar(classes: Classe[] = ['A', 'B', 'nenhum']) {
  const pedidos: {
    entrada: number[]
    responder: (probabilidades: number[]) => Promise<void>
    falhar: (erro: Error) => Promise<void>
  }[] = []
  const esperar = () => new Promise<void>((resolve) => setTimeout(resolve))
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
      expect.any(Number),
    )
  })

  describe('com movimento', () => {
    /** Mostra a letra por `ms`, subindo até `ate`. Devolve o que foi lido nesse trecho. */
    function camera() {
      const montado = montar()
      let agora = 0
      let subiu = 0
      return {
        ...montado,
        ver(letra: keyof typeof SINAIS | null, ms: number, ate = subiu) {
          montado.aoLer.mockClear()
          const [inicio, passos] = [subiu, ms / 50]
          for (let i = 1; i <= passos; i++) {
            agora += 50
            subiu = inicio + ((ate - inicio) * i) / passos
            montado.reconhecedor.receber(letra && quadroDe(letra, subiu), agora)
          }
          return montado.aoLer.mock.calls.map(([leitura]) => leitura)
        },
      }
    }

    it('entrega a letra uma vez, com a hora em que a mão de partida apareceu', () => {
      const { ver } = camera()
      ver('K', 400)
      ver('K', 400, 1)
      expect(ver('K', 500)).toEqual([{ tipo: 'movimento', letra: 'K', desde: 50, substitui: [] }])
    })

    it('enquanto a mão anda, não repete o aviso nem diz que a mão sumiu', () => {
      const { ver } = camera()
      expect(ver('K', 400)).toHaveLength(8)
      ver('K', 200, 0.5)
      expect(ver('K', 200, 1)).toEqual([])
      expect(ver(null, 100)).toEqual([])
    })

    it('depois da letra, espera a mão mudar para voltar a ler', () => {
      const { ver } = camera()
      ver('K', 400)
      ver('K', 400, 1)
      ver('K', 300)
      expect(ver('K', 2000)).toEqual([])
      expect(ver('Y', 300)).toEqual([])
      expect(ver('Y', 200)).toContainEqual({ tipo: 'letra', letra: 'Y', confianca: null })
    })

    it('o modelo pode responder atrasado: a letra do movimento continua valendo', async () => {
      const { ver, pedidos, aoLer } = camera()
      ver('A', 50) // o modelo fica pensando nesta mão
      ver('K', 400)
      ver('K', 400, 1)
      ver('K', 300)
      await pedidos[0].responder([0.9, 0.05, 0.05])
      expect(aoLer.mock.calls.at(-1)![0]).toMatchObject({ tipo: 'movimento', letra: 'K' })
    })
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
    expect(aoLer).toHaveBeenCalledExactlyOnceWith({ tipo: 'sem-mao' }, expect.any(Number))
    await pedidos[0].responder([0.9, 0.05, 0.05])
    expect(aoLer).toHaveBeenCalledTimes(1)
  })

  it('lê por regra, na hora e sem o modelo, uma letra que ele não aprendeu', () => {
    const { reconhecedor, pedidos, aoLer } = montar()
    reconhecedor.receber(quadroDe('Y'))
    expect(aoLer).toHaveBeenCalledExactlyOnceWith(
      { tipo: 'letra', letra: 'Y', confianca: null },
      expect.any(Number),
    )
    expect(pedidos).toHaveLength(0)
  })

  it('deixa a letra com o modelo quando ele aprendeu', () => {
    const { reconhecedor, pedidos, aoLer } = montar(['A', 'F'])
    reconhecedor.receber(quadroDe('F'))
    expect(aoLer).not.toHaveBeenCalled()
    expect(pedidos).toHaveLength(1)
  })

  it('a mão de H e K parada avisa que falta o movimento', () => {
    const { reconhecedor, aoLer } = montar()
    reconhecedor.receber(quadroDe('K'))
    expect(aoLer).toHaveBeenCalledExactlyOnceWith({ tipo: 'falta-movimento' }, expect.any(Number))
  })

  it('ignora o resultado atrasado do modelo quando uma regra já leu a mão nova', async () => {
    const { reconhecedor, pedidos, aoLer } = montar()
    reconhecedor.receber(quadro)
    reconhecedor.receber(quadroDe('Y'))
    await pedidos[0].responder([0.9, 0.05, 0.05])
    expect(aoLer).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ letra: 'Y' }),
      expect.any(Number),
    )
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
