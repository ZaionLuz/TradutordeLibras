import { LETRAS, type Classe } from '../coleta/gravacao.ts'

export const ALFABETO = [...'ABCÇDEFGHIJKLMNOPQRSTUVWXYZ']

export type Estado = 'atual' | 'normal' | 'desconhecida' | 'movimento'

/**
 * Como mostrar uma letra no quadro. `conhecidas` são as classes do modelo (null sem modelo);
 * as letras fora de LETRAS têm movimento e ficaram para a fase 2.
 */
export function estadoDaLetra(
  letra: string,
  atual: Classe | null,
  conhecidas: readonly Classe[] | null,
): Estado {
  if (!(LETRAS as readonly string[]).includes(letra)) return 'movimento'
  if (letra === atual) return 'atual'
  if (conhecidas && !(conhecidas as readonly string[]).includes(letra)) return 'desconhecida'
  return 'normal'
}
