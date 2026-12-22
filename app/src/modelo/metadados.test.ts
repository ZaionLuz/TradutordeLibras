import { describe, expect, it } from 'vitest'
import { lerMetadados } from './metadados.ts'

// os campos que treino/treinar.py grava em letras.json
const bom = {
  classes: ['A', 'B', 'nenhum'],
  versaoDaNormalizacao: 1,
  mediapipe: ['1.5.0'],
  limiar: 0.8,
  epocas: 100,
  avaliacao: 'por gravação',
  media: 0.9,
  pessoas: 1,
  aviso: 'uma pessoa só',
  criadoEm: '2026-12-22',
}

const ler = (mudanca: object = {}) => lerMetadados(JSON.stringify({ ...bom, ...mudanca }))

describe('lerMetadados', () => {
  it('devolve o que o app usa', () => {
    expect(ler()).toEqual({ classes: ['A', 'B', 'nenhum'], limiar: 0.8, aviso: 'uma pessoa só' })
  })

  it('aceita aviso vazio', () => {
    expect(ler({ aviso: null })?.aviso).toBeNull()
  })

  // o Vite responde com a página do app, e status 200, quando o arquivo não existe
  it.each(['<!doctype html><html></html>', '\n  <!DOCTYPE html>'])(
    'entende que uma página HTML quer dizer que não há modelo',
    (texto) => {
      expect(lerMetadados(texto)).toBeNull()
    },
  )

  it.each([
    [{ versaoDaNormalizacao: 2 }, /normalização/],
    [{ mediapipe: ['1.4.0'] }, /MediaPipe/],
    [{ mediapipe: ['1.5.0', '1.4.0'] }, /MediaPipe/],
    [{ mediapipe: [] }, /MediaPipe/],
    [{ classes: ['A'] }, /classes/],
    [{ classes: ['A', 'H'] }, /classes/],
    [{ classes: ['A', 'A'] }, /classes/],
    [{ limiar: 0 }, /limiar/],
    [{ limiar: 1.5 }, /limiar/],
    [{ limiar: '0.8' }, /limiar/],
  ])('recusa %o', (mudanca, mensagem) => {
    expect(() => ler(mudanca)).toThrow(mensagem)
  })

  it('recusa um arquivo corrompido', () => {
    expect(() => lerMetadados('{"classes": [')).toThrow(/letras\.json/)
  })
})
