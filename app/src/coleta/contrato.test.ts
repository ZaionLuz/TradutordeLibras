import { describe, expect, it } from 'vitest'
import exemplo from '../../../fixtures/exemplo-de-coleta.json' with { type: 'json' }
import { quadroDoResultado } from '../maos/quadro.ts'
import {
  adicionarQuadro,
  montarArquivo,
  novaGravacao,
  type Classe,
  type Gravacao,
} from './gravacao.ts'

const emObjetos = (pontos: number[][]) => pontos.map(([x, y, z]) => ({ x, y, z, visibility: 0 }))

// o treino em Python lê este mesmo arquivo (treino/testes/test_dados.py)
describe('contrato com o treino', () => {
  it('o arquivo exportado pelo app é igual ao exemplo', () => {
    const gravacoes = new Map<string, Gravacao>()

    for (const amostra of exemplo.amostras) {
      const mao = [
        {
          categoryName: amostra.mao === 'esquerda' ? 'Left' : 'Right',
          score: amostra.confiancaDaMao,
          index: 0,
          displayName: '',
        },
      ]
      const quadro = quadroDoResultado(
        {
          landmarks: [emObjetos(amostra.pontos)],
          worldLandmarks: [emObjetos(amostra.pontosMundo)],
          handedness: [mao],
          handednesses: [mao],
        },
        amostra.largura,
        amostra.altura,
      )
      const atual =
        gravacoes.get(amostra.gravacao) ??
        novaGravacao(amostra.gravacao, amostra.letra as Classe)
      gravacoes.set(amostra.gravacao, adicionarQuadro(atual, quadro, amostra.tempoMs))
    }

    const amostras = [...gravacoes.values()].flatMap((gravacao) => gravacao.amostras)
    const arquivo = montarArquivo(exemplo.pessoa, amostras, new Date(2026, 11, 21))

    expect(arquivo).toEqual(exemplo)
  })
})
