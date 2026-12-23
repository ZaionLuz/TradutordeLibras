import type { Quadro } from '../maos/quadro.ts'

/**
 * As letras que uma foto da mão basta para mostrar. Ç H J K X Y Z têm movimento: o app as lê por
 * regras (modelo/formas.ts e movimento/), sem amostras.
 */
export const LETRAS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'I', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W',
] as const
/** Mão visível sem fazer letra: repouso, mão aberta, passagem entre letras. */
export const SEM_SINAL = 'nenhum'
export const CLASSES = [...LETRAS, SEM_SINAL] as const
export type Classe = (typeof CLASSES)[number]

export const AMOSTRAS_POR_GRAVACAO = 30
/** Cerca de 10 amostras por segundo: quadros seguidos são quase iguais. */
const INTERVALO_MS = 90

export const VERSAO_DO_FORMATO = 1
export const VERSAO_DO_CONSENTIMENTO = 1
export const VERSAO_DO_MEDIAPIPE = '1.5.0'

export interface Amostra extends Quadro {
  letra: Classe
  /** Igual em todas as amostras de uma mesma gravação. */
  gravacao: string
  /** Tempo desde a primeira amostra da gravação. */
  tempoMs: number
}

export interface Gravacao {
  id: string
  letra: Classe
  amostras: Amostra[]
  inicio: number | null
  ultimo: number | null
}

export function novaGravacao(id: string, letra: Classe): Gravacao {
  return { id, letra, amostras: [], inicio: null, ultimo: null }
}

/** Devolve a mesma gravação quando o quadro não deve ser guardado. */
export function adicionarQuadro(gravacao: Gravacao, quadro: Quadro | null, agora: number): Gravacao {
  if (!quadro || gravacao.amostras.length >= AMOSTRAS_POR_GRAVACAO) return gravacao
  if (gravacao.ultimo !== null && agora - gravacao.ultimo < INTERVALO_MS) return gravacao

  const inicio = gravacao.inicio ?? agora
  const amostra: Amostra = {
    letra: gravacao.letra,
    gravacao: gravacao.id,
    tempoMs: Math.round(agora - inicio),
    ...quadro,
  }
  return { ...gravacao, inicio, ultimo: agora, amostras: [...gravacao.amostras, amostra] }
}

/** Código anônimo: só um número, para ninguém escrever o próprio nome. */
export function codigoDaPessoa(numero: number): string | null {
  const valido = Number.isInteger(numero) && numero >= 1 && numero <= 99
  return valido ? `P${String(numero).padStart(2, '0')}` : null
}

export function apagarUltimaGravacao(amostras: Amostra[]): Amostra[] {
  const ultima = amostras.at(-1)?.gravacao
  return amostras.filter((amostra) => amostra.gravacao !== ultima)
}

export function contarPorClasse(amostras: Amostra[]): Record<Classe, number> {
  const contagem = Object.fromEntries(CLASSES.map((classe) => [classe, 0])) as Record<Classe, number>
  for (const amostra of amostras) contagem[amostra.letra]++
  return contagem
}

/** A data local no formato 2026-12-22. */
export function dataIso(data: Date): string {
  const dois = (numero: number) => String(numero).padStart(2, '0')
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`
}

export function montarArquivo(pessoa: string, amostras: Amostra[], hoje: Date) {
  return {
    formato: VERSAO_DO_FORMATO,
    pessoa,
    mediapipe: VERSAO_DO_MEDIAPIPE,
    consentimento: VERSAO_DO_CONSENTIMENTO,
    exportadoEm: dataIso(hoje),
    amostras,
  }
}

export type ArquivoDeAmostras = ReturnType<typeof montarArquivo>

export function nomeDoArquivo(arquivo: ArquivoDeAmostras): string {
  // o prefixo "amostras" faz o .gitignore ignorar o arquivo
  return `amostras_${arquivo.pessoa}_${arquivo.exportadoEm}.json`
}
