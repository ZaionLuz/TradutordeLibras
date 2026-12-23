import type { Classe } from '../coleta/gravacao.ts'

/** As 27 letras do alfabeto manual, na ordem. */
export const ALFABETO = [
  'A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
] as const
export type Letra = (typeof ALFABETO)[number]

/** Lidas por regras de geometria (modelo/formas.ts) enquanto o modelo não as aprende. */
const POR_REGRA: readonly Letra[] = ['F', 'G', 'M', 'N', 'P', 'Q', 'T', 'X', 'Y']
/** Só viram letra com o movimento (movimento/movimento.ts). */
const COM_MOVIMENTO = ['Ç', 'H', 'J', 'K', 'Z'] as const satisfies readonly Letra[]
export type LetraComMovimento = (typeof COM_MOVIMENTO)[number]

export type Leitor = 'modelo' | 'regra' | 'movimento' | 'ninguem'

/** Quem lê a letra no app. `conhecidas` são as classes do modelo (null sem modelo). */
export function quemLe(letra: Letra, conhecidas: readonly Classe[] | null): Leitor {
  if ((conhecidas as readonly string[] | null)?.includes(letra)) return 'modelo'
  if (POR_REGRA.includes(letra)) return 'regra'
  if ((COM_MOVIMENTO as readonly Letra[]).includes(letra)) return 'movimento'
  return conhecidas ? 'ninguem' : 'modelo'
}
