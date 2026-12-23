import { PASTA_DO_MODELO } from './sessao.ts'

/** Lê um arquivo da pasta do modelo. Só devolve null quando ele não existe: o modelo não foi treinado. */
export async function buscarTexto(arquivo: string): Promise<string | null> {
  const resposta = await fetch(`${PASTA_DO_MODELO}${arquivo}`)
  if (resposta.status === 404) return null
  if (!resposta.ok) {
    throw new Error(`O servidor respondeu com o erro ${resposta.status}. Tente de novo em instantes.`)
  }
  return resposta.text()
}
