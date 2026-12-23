/** A revisão de quem sabe Libras: uma nota e um comentário para cada desenho e exemplo do app. */

export const NOTAS = {
  certo: 'Certo',
  errado: 'Errado',
  regiao: 'Muda de uma região para outra',
  naoSei: 'Não sei dizer',
} as const
export type Nota = keyof typeof NOTAS
/** No texto copiado, o que precisa mudar vem primeiro. */
const POR_URGENCIA: readonly Nota[] = ['errado', 'regiao', 'naoSei', 'certo']

export interface Resposta {
  nota: Nota | null
  comentario: string
}
export type Respostas = Record<string, Resposta>

export interface Item {
  /** "letra A" ou "sinal SIM": aparece no texto copiado. */
  id: string
  nome: string
}

export interface Guardado {
  respostas: Respostas
  /** A relação da pessoa com a Libras, se ela quiser contar. Sem nome. */
  quem: string
}

const ehResposta = (valor: unknown): valor is Resposta => {
  const { nota, comentario } = (valor ?? {}) as Partial<Resposta>
  return (nota === null || (typeof nota === 'string' && nota in NOTAS)) && typeof comentario === 'string'
}

/** O que ficou guardado neste navegador; vazio se não havia nada ou se não serve mais. */
export function lerGuardado(texto: string | null): Guardado {
  try {
    const { respostas, quem } = JSON.parse(texto || '{}')
    if (Object.values(respostas).every(ehResposta) && typeof quem === 'string') return { respostas, quem }
  } catch {
    // cai no vazio
  }
  return { respostas: {}, quem: '' }
}

/** O índice do primeiro item sem nota, ou -1. */
export const proximoSemResposta = (itens: readonly Item[], respostas: Respostas) =>
  itens.findIndex(({ id }) => !respostas[id]?.nota)

/** A revisão em texto: primeiro o que precisa mudar. */
export function escreverRevisao(
  itens: readonly Item[],
  respostas: Respostas,
  quem: string,
  { data, versao }: { data: string; versao: string },
) {
  const linha = ({ id }: Item) => {
    const comentario = respostas[id]?.comentario.replace(/\s+/g, ' ').trim()
    return comentario ? `${id}: ${comentario}` : id
  }
  const grupo = (nome: string, deste: readonly Item[]) =>
    deste.length ? ['', `${nome} (${deste.length})`, ...deste.map(linha)] : []
  const com = (nota: Nota | null) => itens.filter(({ id }) => (respostas[id]?.nota ?? null) === nota)
  return [
    `Revisão do app Alfabeto manual de Libras, ${data}, versão ${versao}`,
    ...(quem.trim() ? [`Quem revisou: ${quem.trim()}`] : []),
    `Respondidos: ${itens.length - com(null).length} de ${itens.length}`,
    ...POR_URGENCIA.flatMap((nota) => grupo(NOTAS[nota], com(nota))),
    ...grupo('Sem resposta', com(null)),
  ].join('\n')
}
