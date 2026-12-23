import { afterEach, expect, test, vi } from 'vitest'
import { buscarTexto } from './buscar.ts'

const responder = (corpo: string, status: number) =>
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(corpo, { status })))

afterEach(() => vi.unstubAllGlobals())

test('devolve o conteúdo do arquivo', async () => {
  responder('{"a":1}', 200)
  expect(await buscarTexto('letras.json')).toBe('{"a":1}')
})

test('sem o arquivo, devolve null: o modelo não foi treinado', async () => {
  responder('', 404)
  expect(await buscarTexto('letras.json')).toBeNull()
})

test('uma falha do servidor é erro, e não falta de modelo', async () => {
  responder('', 503)
  await expect(buscarTexto('letras.json')).rejects.toThrow('503')
})
