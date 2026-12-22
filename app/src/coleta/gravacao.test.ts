import { describe, expect, it } from 'vitest'
import pacote from '../../package.json' with { type: 'json' }
import type { Quadro } from '../maos/quadro.ts'
import {
  adicionarQuadro,
  AMOSTRAS_POR_GRAVACAO,
  apagarUltimaGravacao,
  CLASSES,
  codigoDaPessoa,
  contarPorClasse,
  montarArquivo,
  nomeDoArquivo,
  novaGravacao,
  VERSAO_DO_MEDIAPIPE,
} from './gravacao.ts'

const quadro: Quadro = {
  largura: 640,
  altura: 480,
  mao: 'direita',
  confiancaDaMao: 0.9,
  pontos: Array.from({ length: 21 }, () => [0.5, 0.5, 0]),
  pontosMundo: Array.from({ length: 21 }, () => [0, 0, 0]),
}

/** Grava um quadro em cada um dos instantes dados. */
function gravar(instantes: number[], id = 'g1') {
  return instantes.reduce((gravacao, agora) => adicionarQuadro(gravacao, quadro, agora), novaGravacao(id, 'A'))
}

describe('classes', () => {
  it('tem as 20 letras sem movimento e "nenhum"', () => {
    expect(CLASSES).toHaveLength(21)
    expect(CLASSES).toContain('nenhum')
    for (const comMovimento of ['Ç', 'H', 'J', 'K', 'X', 'Y', 'Z']) {
      expect(CLASSES).not.toContain(comMovimento)
    }
  })
})

describe('adicionarQuadro', () => {
  it('ignora quadros sem mão', () => {
    expect(adicionarQuadro(novaGravacao('g1', 'A'), null, 0).amostras).toEqual([])
  })

  it('guarda no máximo cerca de 10 amostras por segundo', () => {
    expect(gravar([1000, 1033, 1066, 1100]).amostras.map((a) => a.tempoMs)).toEqual([0, 100])
  })

  it('para quando a gravação está completa', () => {
    const instantes = Array.from({ length: 50 }, (_, i) => i * 100)
    expect(gravar(instantes).amostras).toHaveLength(AMOSTRAS_POR_GRAVACAO)
  })

  it('marca cada amostra com a letra e a gravação', () => {
    expect(gravar([0]).amostras[0]).toMatchObject({ letra: 'A', gravacao: 'g1', mao: 'direita' })
  })
})

describe('codigoDaPessoa', () => {
  it('gera um código sem nome', () => {
    expect(codigoDaPessoa(1)).toBe('P01')
    expect(codigoDaPessoa(42)).toBe('P42')
  })

  it.each([0, 100, 1.5, Number.NaN])('recusa %s', (numero) => {
    expect(codigoDaPessoa(numero)).toBeNull()
  })
})

describe('amostras guardadas', () => {
  const amostras = [...gravar([0, 100], 'g1').amostras, ...gravar([0, 100, 200], 'g2').amostras]

  it('apaga só a última gravação', () => {
    expect(apagarUltimaGravacao(amostras).map((a) => a.gravacao)).toEqual(['g1', 'g1'])
    expect(apagarUltimaGravacao([])).toEqual([])
  })

  it('conta por letra', () => {
    expect(contarPorClasse(amostras).A).toBe(5)
    expect(contarPorClasse(amostras).B).toBe(0)
  })
})

describe('arquivo exportado', () => {
  const arquivo = montarArquivo('P01', gravar([0]).amostras, new Date(2026, 11, 21, 23, 30))

  it('identifica o formato, a pessoa e as versões, com a data local', () => {
    expect(arquivo).toMatchObject({
      formato: 1,
      pessoa: 'P01',
      mediapipe: '1.5.0',
      consentimento: 1,
      exportadoEm: '2026-12-21',
    })
  })

  it('só leva pontos e dados sobre eles, nenhuma imagem', () => {
    expect(Object.keys(arquivo.amostras[0]).sort()).toEqual([
      'altura',
      'confiancaDaMao',
      'gravacao',
      'largura',
      'letra',
      'mao',
      'pontos',
      'pontosMundo',
      'tempoMs',
    ])
  })

  it('tem um nome que o .gitignore ignora', () => {
    expect(nomeDoArquivo(arquivo)).toBe('amostras_P01_2026-12-21.json')
  })

  it('informa a versão do MediaPipe que está instalada', () => {
    expect(VERSAO_DO_MEDIAPIPE).toBe(pacote.dependencies['@mediapipe/tasks-vision'])
  })
})
