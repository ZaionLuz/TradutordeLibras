import { describe, expect, it } from 'vitest'
import { escreverRevisao, lerGuardado, proximoSemResposta, type Respostas } from './respostas.ts'

const itens = [{ id: 'letra A', nome: 'A' }, { id: 'letra B', nome: 'B' }, { id: 'sinal SIM', nome: 'sim' }]
const dados = { data: '23/12/2026', versao: 'abc1234' }

describe('revisão', () => {
  it('põe o que está errado primeiro e conta o que ficou sem resposta', () => {
    const respostas: Respostas = {
      'letra A': { nota: 'certo', comentario: '' },
      'sinal SIM': { nota: 'errado', comentario: ' a mão\nfecha antes ' },
    }
    const texto = escreverRevisao(itens, respostas, 'sou surda e professora', dados)
    expect(texto).toContain('sou surda e professora')
    expect(texto).toContain('Respondidos: 2 de 3')
    expect(texto).toContain('sinal SIM: a mão fecha antes')
    expect(texto.indexOf('Errado')).toBeLessThan(texto.indexOf('Certo'))
    expect(texto).toMatch(/Sem resposta \(1\)\nletra B/)
  })

  it('um comentário sem nota não se perde', () => {
    const respostas: Respostas = { 'letra B': { nota: null, comentario: 'polegar para dentro' } }
    expect(escreverRevisao(itens, respostas, '', dados)).toContain('letra B: polegar para dentro')
  })

  it('continua de onde parou', () => {
    const respostas: Respostas = { 'letra A': { nota: 'certo', comentario: '' } }
    expect(proximoSemResposta(itens, respostas)).toBe(1)
    const todas = Object.fromEntries(itens.map(({ id }) => [id, { nota: 'certo', comentario: '' }])) as Respostas
    expect(proximoSemResposta(itens, todas)).toBe(-1)
  })

  it('recomeça do zero se o que estava guardado não serve', () => {
    const vazio = { respostas: {}, quem: '' }
    for (const texto of [null, '', '{', '[]', '{"respostas":{"x":{"nota":"talvez"}}}']) {
      expect(lerGuardado(texto)).toEqual(vazio)
    }
    const guardado = { respostas: { 'letra A': { nota: 'regiao', comentario: 'no sul' } }, quem: 'intérprete' }
    expect(lerGuardado(JSON.stringify(guardado))).toEqual(guardado)
  })
})
