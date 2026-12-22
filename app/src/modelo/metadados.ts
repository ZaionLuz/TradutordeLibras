import { CLASSES, VERSAO_DO_MEDIAPIPE, type Classe } from '../coleta/gravacao.ts'
import { VERSAO_DA_NORMALIZACAO } from './normalizar.ts'

/** O que o app usa do letras.json gravado por treino/treinar.py. */
export interface Metadados {
  /** Na ordem das saídas do modelo. */
  classes: Classe[]
  /** Com confiança menor, a letra não é mostrada. */
  limiar: number
  /** Ressalva do treino, como "as amostras são de uma pessoa só". */
  aviso: string | null
}

const ehClasse = (valor: unknown): valor is Classe => (CLASSES as readonly unknown[]).includes(valor)

/**
 * Devolve null quando não há modelo: para um arquivo que não existe, o Vite responde
 * com a página do app. Lança um erro quando o modelo não serve para esta versão do app.
 */
export function lerMetadados(texto: string): Metadados | null {
  if (texto.trimStart().startsWith('<')) return null

  let dados
  try {
    dados = JSON.parse(texto)
  } catch {
    throw new Error('O arquivo letras.json está corrompido. Treine o modelo de novo.')
  }

  const { classes, limiar, mediapipe, aviso, versaoDaNormalizacao } = dados
  const recusar = (motivo: string) => {
    throw new Error(`Este modelo não serve: ${motivo}. Treine de novo.`)
  }
  if (versaoDaNormalizacao !== VERSAO_DA_NORMALIZACAO) recusar('foi feito com outra normalização')
  const versoes: unknown[] = Array.isArray(mediapipe) ? mediapipe : []
  if (!versoes.length || versoes.some((versao) => versao !== VERSAO_DO_MEDIAPIPE)) {
    recusar('as amostras são de outra versão do MediaPipe')
  }
  const validas =
    Array.isArray(classes) &&
    classes.length > 1 &&
    classes.every(ehClasse) &&
    new Set(classes).size === classes.length
  if (!validas) recusar('a lista de classes é inválida')
  if (typeof limiar !== 'number' || !(limiar > 0 && limiar <= 1)) recusar('o limiar é inválido')

  return { classes, limiar, aviso: typeof aviso === 'string' ? aviso : null }
}
