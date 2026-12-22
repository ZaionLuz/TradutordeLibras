import { describe, expect, it } from 'vitest'
import { textoParaFalar, vozLocalEmPortugues } from './voz.ts'

const voz = (name: string, lang: string, localService: boolean, padrao = false) => ({
  name,
  lang,
  localService,
  default: padrao,
})

describe('vozLocalEmPortugues', () => {
  it('escolhe a voz instalada em português do Brasil', () => {
    const vozes = [voz('Zira', 'en-US', true, true), voz('Maria', 'pt-BR', true)]
    expect(vozLocalEmPortugues(vozes)?.name).toBe('Maria')
  })

  it('não usa voz de servidor, mesmo em pt-BR: ela mandaria o texto para fora', () => {
    expect(vozLocalEmPortugues([voz('Google', 'pt-BR', false, true)])).toBeNull()
  })

  it('aceita o código escrito com sublinhado', () => {
    expect(vozLocalEmPortugues([voz('Android', 'pt_BR', true)])?.name).toBe('Android')
  })

  it('não usa o português de Portugal nem outra língua', () => {
    const vozes = [voz('Helia', 'pt-PT', true), voz('Zira', 'en-US', true)]
    expect(vozLocalEmPortugues(vozes)).toBeNull()
  })

  it('prefere a voz marcada como padrão', () => {
    const vozes = [voz('Maria', 'pt-BR', true), voz('Daniel', 'pt-BR', true, true)]
    expect(vozLocalEmPortugues(vozes)?.name).toBe('Daniel')
  })
})

describe('textoParaFalar', () => {
  it('passa para minúsculas, porque algumas vozes soletram maiúsculas', () => {
    expect(textoParaFalar('OI MUNDO ')).toBe('oi mundo')
  })
})
