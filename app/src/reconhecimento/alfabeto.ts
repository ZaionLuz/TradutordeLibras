import { LETRAS, type Classe } from '../coleta/gravacao.ts'

const ALFABETO = [...'ABCÇDEFGHIJKLMNOPQRSTUVWXYZ']

/**
 * Separa as 27 letras pelo que o app consegue ler. `conhecidas` são as classes do modelo
 * (null sem modelo); as letras fora de LETRAS têm movimento e ficaram para a fase 2.
 */
export function separarAlfabeto(conhecidas: readonly Classe[] | null) {
  const paradas: readonly string[] = LETRAS
  const aprendeu = (letra: string) => !conhecidas || (conhecidas as readonly string[]).includes(letra)
  return {
    conhece: paradas.filter(aprendeu),
    aindaNao: paradas.filter((letra) => !aprendeu(letra)),
    comMovimento: ALFABETO.filter((letra) => !paradas.includes(letra)),
  }
}
