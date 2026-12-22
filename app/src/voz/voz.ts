type Voz = Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default'>

/**
 * Só vozes instaladas no computador (`localService`): as outras mandam o texto para um servidor,
 * e a CSP não impede isso.
 */
export function vozLocalEmPortugues<V extends Voz>(vozes: readonly V[]): V | null {
  const servem = vozes.filter(
    (voz) => voz.localService && voz.lang.replace('_', '-').toLowerCase() === 'pt-br',
  )
  return servem.find((voz) => voz.default) ?? servem[0] ?? null
}

/** Em minúsculas: algumas vozes soletram palavras escritas em maiúsculas. */
export const textoParaFalar = (texto: string) => texto.trim().toLocaleLowerCase('pt-BR')
