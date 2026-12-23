import type { MovimentoLido } from '../movimento/movimento.ts'
import type { Letra } from '../reconhecimento/alfabeto.ts'

/** A letra entra depois deste tempo sendo reconhecida. */
export const TEMPO_PARA_ENTRAR_MS = 1000
/** Ausências mais curtas que isto são só uma oscilação do reconhecimento. */
export const TEMPO_PARA_SOLTAR_MS = 300
/** O máximo que uma leitura vale: uma página travada não pode fazer a letra entrar. */
const MAIOR_INTERVALO_MS = 250

export interface Montagem {
  texto: string
  /** A letra que está sendo cronometrada. */
  candidata: Letra | null
  estavelMs: number
  /** Há quanto tempo a leitura é diferente da candidata. */
  foraMs: number
  /** A candidata já foi escrita: só entra de novo depois de ser solta. */
  jaEntrou: boolean
  /** Quando a letra que está no fim do texto entrou pelo sinal; null depois de um botão. */
  entrouEm: number | null
  ultimaLeitura: number | null
}

export const MONTAGEM_VAZIA: Montagem = {
  texto: '',
  candidata: null,
  estavelMs: 0,
  foraMs: 0,
  jaEntrou: false,
  entrouEm: null,
  ultimaLeitura: null,
}

export type Acao =
  /** `letra` é null quando não há mão, não há sinal ou a confiança é baixa. */
  | { tipo: 'leitura'; letra: Letra | null; agora: number }
  | ({ tipo: 'movimento' } & MovimentoLido)
  | { tipo: 'interromper' }
  | { tipo: 'espaco' }
  | { tipo: 'apagar' }
  | { tipo: 'limpar' }

export function montar(montagem: Montagem, acao: Acao): Montagem {
  const { texto } = montagem
  switch (acao.tipo) {
    case 'leitura':
      return ler(montagem, acao.letra, acao.agora)
    case 'movimento': {
      // a letra da mão de partida, se já foi escrita, vira a do movimento: C vira Ç, I vira J
      const { entrouEm } = montagem
      const nestaPose = entrouEm !== null && entrouEm >= acao.desde
      const troca = nestaPose && acao.substitui.some((letra) => texto.endsWith(letra))
      return { ...MONTAGEM_VAZIA, texto: (troca ? texto.slice(0, -1) : texto) + acao.letra }
    }
    case 'interromper':
      return { ...MONTAGEM_VAZIA, texto }
    case 'espaco':
      if (!texto || texto.endsWith(' ')) return montagem
      return { ...montagem, texto: `${texto} `, entrouEm: null }
    case 'apagar':
      return { ...montagem, texto: texto.slice(0, -1), entrouEm: null }
    case 'limpar':
      return { ...montagem, texto: '', entrouEm: null }
  }
}

function ler(montagem: Montagem, letra: Letra | null, agora: number): Montagem {
  const { ultimaLeitura } = montagem
  const passou = ultimaLeitura === null ? 0 : Math.min(agora - ultimaLeitura, MAIOR_INTERVALO_MS)
  let { texto, candidata, estavelMs, foraMs, jaEntrou, entrouEm } = montagem

  if (letra === candidata) {
    foraMs = 0
    if (candidata !== null) estavelMs += passou
  } else {
    foraMs += passou
    // sem candidata, a letra nova começa a contar na hora
    if (candidata === null || foraMs >= TEMPO_PARA_SOLTAR_MS) {
      candidata = letra
      estavelMs = 0
      foraMs = 0
      jaEntrou = false
    }
  }

  if (candidata !== null && !jaEntrou && estavelMs >= TEMPO_PARA_ENTRAR_MS) {
    texto += candidata
    jaEntrou = true
    entrouEm = agora
  }
  return { texto, candidata, estavelMs, foraMs, jaEntrou, entrouEm, ultimaLeitura: agora }
}

/** De 0 a 1: quanto falta para `letra` ser escrita. */
export function progresso({ candidata, estavelMs, jaEntrou }: Montagem, letra: Letra): number {
  // indo direto para outra letra, a candidata ainda é a anterior por um instante
  if (candidata !== letra) return 0
  return jaEntrou ? 1 : estavelMs / TEMPO_PARA_ENTRAR_MS
}
