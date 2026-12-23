import { describe, expect, it } from 'vitest'
import { ALFABETO } from '../reconhecimento/alfabeto.ts'
import { MONTAGEM_VAZIA, montar } from '../texto/montagem.ts'
import {
  avancar, comecar, contar, deuDePrimeira, escreverPlacar, letraQueEntrou, PAUSA_MS, sortear, type Rodada,
} from './rodada.ts'

/** Deixa o tempo passar em passos curtos, como a tela faz. */
function esperar(rodada: Rodada, ms: number) {
  const comeco = rodada.ultimo ?? 0
  for (let passou = 0; passou <= ms; passou += 200) {
    rodada = avancar(rodada, { tipo: 'tempo', agora: comeco + passou })
  }
  return rodada
}
const ler = (rodada: Rodada, lido: string) => avancar(rodada, { tipo: 'leu', lido })

describe('rodada', () => {
  it('passa para o próximo pedido depois do acerto', () => {
    let rodada = ler(comecar('letras', ['A', 'B']), 'A')
    expect(rodada).toMatchObject({ fase: 'resposta', atual: 0 })
    rodada = esperar(rodada, PAUSA_MS + 200)
    expect(rodada).toMatchObject({ fase: 'fazendo', atual: 1 })
    expect(esperar(ler(rodada, 'B'), PAUSA_MS + 200).fase).toBe('fim')
  })

  it('guarda o que foi lido no lugar e não chama de primeira', () => {
    const rodada = ler(ler(comecar('letras', ['U']), 'R'), 'U')
    expect(rodada.pedidos[0]).toMatchObject({ lidos: ['R'], fim: 'acertou' })
    expect(deuDePrimeira(rodada.pedidos[0])).toBe(false)
  })

  it('a mão parada antes do movimento não é erro, mas fica anotada', () => {
    const rodada = ler(ler(comecar('letras', ['J']), 'I'), 'J')
    expect(deuDePrimeira(rodada.pedidos[0])).toBe(true)
    const semMovimento = esperar(ler(comecar('letras', ['J']), 'I'), 60_000)
    expect(semMovimento.pedidos[0]).toMatchObject({ lidos: ['I'], fim: 'tempo' })
  })

  it('a letra anterior, com a mão ainda no lugar, não vira erro do pedido seguinte', () => {
    const rodada = esperar(ler(comecar('letras', ['A', 'B']), 'A'), PAUSA_MS + 200)
    expect(ler(rodada, 'A').pedidos[1].lidos).toEqual([])
    expect(ler(rodada, 'S').pedidos[1].lidos).toEqual(['S'])
  })

  it('acaba o tempo sozinho, sem ninguém tocar no teclado', () => {
    expect(esperar(comecar('letras', ['A']), 60_000)).toMatchObject({ fase: 'fim', pedidos: [{ fim: 'tempo' }] })
  })

  it('uma página travada não gasta o tempo do pedido', () => {
    let rodada = avancar(comecar('letras', ['A']), { tipo: 'tempo', agora: 0 })
    rodada = avancar(rodada, { tipo: 'tempo', agora: 60_000 })
    expect(rodada.fase).toBe('fazendo')
  })

  it('na pausa o tempo não passa e nada é lido', () => {
    const pausada = avancar(comecar('letras', ['A']), { tipo: 'pausar' })
    expect(ler(esperar(pausada, 60_000), 'A')).toMatchObject({ fase: 'fazendo', ms: 0 })
    expect(ler(avancar(pausada, { tipo: 'pausar' }), 'A').fase).toBe('resposta')
  })

  it('na resposta nada mais é lido', () => {
    const rodada = ler(comecar('letras', ['A', 'B']), 'A')
    expect(ler(rodada, 'B')).toBe(rodada)
  })

  it('num sinal, só conta o movimento que começou com o pedido na tela', () => {
    const comecou = (rodada: Rodada) => avancar(rodada, { tipo: 'sinalizando' })
    const naoLeu = (rodada: Rodada) => avancar(rodada, { tipo: 'nao-reconheceu' })
    let rodada = comecar('sinais', ['SIM', 'RUA'])
    expect(naoLeu(rodada).pedidos[0].semResposta).toBe(0)
    rodada = naoLeu(comecou(rodada))
    expect(rodada.pedidos[0].semResposta).toBe(1)
    rodada = ler(comecou(rodada), 'SIM')
    expect(rodada.pedidos[0].fim).toBe('acertou')
    expect(deuDePrimeira(rodada.pedidos[0])).toBe(false)
    // baixar as mãos depois do acerto não gasta uma tentativa do próximo
    rodada = esperar(comecou(rodada), PAUSA_MS + 200)
    expect(naoLeu(rodada).pedidos[1].semResposta).toBe(0)
  })
})

describe('placar', () => {
  it('separa o que saiu de primeira do resto, e não conta o que ficou sem fazer', () => {
    let rodada = comecar('letras', ['A', 'U', 'Z', 'M', 'B'])
    rodada = esperar(ler(rodada, 'A'), PAUSA_MS + 200)
    rodada = esperar(ler(ler(rodada, 'R'), 'U'), PAUSA_MS + 200)
    rodada = avancar(rodada, { tipo: 'pular' })
    rodada = esperar(rodada, PAUSA_MS + 200)
    while (rodada.fase === 'fazendo') rodada = esperar(rodada, 1000)
    rodada = avancar(rodada, { tipo: 'encerrar' })
    expect(contar(rodada)).toEqual({ feitos: 4, dePrimeira: 1, depois: 1, naoSairam: 1, pulados: 1 })
  })

  it('escreve o placar com o que foi lido no lugar e o que ele não prova', () => {
    let rodada = comecar('letras', ['U', 'Z'])
    rodada = esperar(ler(ler(rodada, 'R'), 'U'), PAUSA_MS + 200)
    rodada = esperar(ler(rodada, 'D'), 60_000)
    const texto = escreverPlacar(rodada, { data: '23/12/2026', versao: 'abc1234', endereco: 'https://exemplo.br/' })
    expect(texto).toContain('De primeira: 0 de 2')
    expect(texto).toContain('U (leu R)')
    expect(texto).toContain('Z (leu D)')
    expect(texto).toContain('versão abc1234')
    expect(texto).toMatch(/pessoa e o app juntos/)
  })
})

describe('sorteio', () => {
  it('não repete e respeita a quantidade', () => {
    const dez = sortear(ALFABETO, 10)
    expect(new Set(dez).size).toBe(10)
    expect(sortear(ALFABETO).toSorted()).toEqual([...ALFABETO].toSorted())
  })

  it('não põe em seguida letras que começam com a mesma mão', () => {
    for (let vez = 0; vez < 200; vez++) {
      const juntas = sortear(ALFABETO).join('')
      expect(juntas).not.toMatch(/CÇ|ÇC|IJ|JI|DZ|ZD|GZ|ZG|LZ|ZL/)
    }
  })
})

it('diz que letra a montagem acabou de escrever', () => {
  const comI = { ...MONTAGEM_VAZIA, texto: 'I', entrouEm: 500 }
  const comJ = montar(comI, { tipo: 'movimento', letra: 'J', desde: 100, substitui: ['I'] })
  expect(letraQueEntrou(comI, comJ)).toBe('J')
  expect(letraQueEntrou(comI, comI)).toBeNull()
})
