import { expect, test, vi } from 'vitest'
import { umaVez } from './umaVez.ts'

test('chamadas repetidas usam o mesmo resultado', async () => {
  const buscar = vi.fn(async () => 'modelo')
  const carregar = umaVez(buscar)

  expect(await Promise.all([carregar(), carregar()])).toEqual(['modelo', 'modelo'])
  await carregar()
  expect(buscar).toHaveBeenCalledTimes(1)
})

test('depois de uma falha, a próxima chamada tenta de novo', async () => {
  const buscar = vi.fn(async () => 'modelo').mockRejectedValueOnce(new Error('sem internet'))
  const carregar = umaVez(buscar)

  await expect(carregar()).rejects.toThrow('sem internet')
  expect(await carregar()).toBe('modelo')
})
