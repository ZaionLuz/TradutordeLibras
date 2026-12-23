import { VERSAO_DO_TRECHO } from './trecho.ts'

/** A classe que a rede usa para dizer "não é nenhum dos sinais que conheço". */
export const OUTRO = 'outro'

/** O que o app usa do sinais.json gravado por treino/treinar_sinais.py. */
export interface MetadadosDosSinais {
  /** Na ordem das saídas da rede, com OUTRO entre elas. */
  classes: string[]
  /** Só os sinais, em ordem alfabética. */
  sinais: string[]
  /** Com confiança menor, o sinal não é escrito. */
  limiar: number
  /** Medido nas gravações do conjunto, com pessoas que a rede não viu: de 0 a 1. */
  medido: { certos: number; trocados: number; semResposta: number; desconhecidosAceitos: number }
}

const ehFracao = (valor: unknown) => typeof valor === 'number' && valor >= 0 && valor <= 1

/** Devolve null quando não há modelo: o Vite responde com a página do app. */
export function lerMetadadosDosSinais(texto: string): MetadadosDosSinais | null {
  if (texto.trimStart().startsWith('<')) return null
  const recusar = (motivo: string): never => {
    throw new Error(`O modelo dos sinais não serve: ${motivo}. Treine de novo.`)
  }
  let dados
  try {
    dados = JSON.parse(texto)
  } catch {
    return recusar('o sinais.json está corrompido')
  }
  const { classes, limiar, versaoDoTrecho, medido } = dados
  if (versaoDoTrecho !== VERSAO_DO_TRECHO) recusar('foi feito com outro recorte')
  const validas =
    Array.isArray(classes) &&
    classes.length > 1 &&
    classes.every((classe) => typeof classe === 'string' && classe) &&
    new Set(classes).size === classes.length
  if (!validas) recusar('a lista de sinais é inválida')
  if (!ehFracao(limiar) || !limiar) recusar('o limiar é inválido')
  const { certos, trocados, semResposta, desconhecidosAceitos } = medido ?? {}
  if (![certos, trocados, semResposta, desconhecidosAceitos].every(ehFracao)) recusar('faltam as medidas')

  const sinais = classes
    .filter((classe: string) => classe !== OUTRO)
    .toSorted((a: string, b: string) => a.localeCompare(b, 'pt-BR'))
  return { classes, sinais, limiar, medido: { certos, trocados, semResposta, desconhecidosAceitos } }
}
