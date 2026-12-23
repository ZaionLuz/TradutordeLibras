import type { ModeloDosSinais } from './carregar.ts'
import { OUTRO } from './metadados.ts'
import { criarSeparador } from './separador.ts'
import { montarEntrada, type Momento } from './trecho.ts'

export type LeituraDeSinal =
  | { tipo: 'esperando' }
  | { tipo: 'sinalizando' }
  /** As mãos não param há tempo demais para ser um sinal isolado. */
  | { tipo: 'longo' }
  | { tipo: 'nao-reconhecido' }
  | { tipo: 'sinal'; sinal: string; confianca: number }

/** Com confiança baixa, ou se parecer outro sinal, não diz qual era o palpite. */
export function interpretarSinal(
  probabilidades: ArrayLike<number>,
  classes: readonly string[],
  limiar: number,
): LeituraDeSinal {
  let melhor = 0
  for (let i = 1; i < classes.length; i++) if (probabilidades[i] > probabilidades[melhor]) melhor = i
  const confianca = probabilidades[melhor]
  if (!(confianca >= limiar) || classes[melhor] === OUTRO) return { tipo: 'nao-reconhecido' }
  return { tipo: 'sinal', sinal: classes[melhor], confianca }
}

/**
 * Transforma os momentos da câmera em leituras. A resposta de um sinal fica na tela até as mãos se
 * mexerem de novo; por isso `aoLer` só é chamado quando algo muda.
 */
export function criarLeitorDeSinais(
  modelo: Pick<ModeloDosSinais, 'classes' | 'limiar' | 'classificar'>,
  aoLer: (leitura: LeituraDeSinal) => void,
  aoFalhar: (erro: unknown) => void,
) {
  const separador = criarSeparador()
  let ultima: LeituraDeSinal['tipo'] = 'esperando'
  let parado = false

  const entregar = (leitura: LeituraDeSinal) => {
    ultima = leitura.tipo
    aoLer(leitura)
  }

  return {
    receber(momento: Momento) {
      if (parado) return
      const vista = separador.ver(momento)
      if (vista.tipo === 'sinalizando' || vista.tipo === 'longo') {
        if (ultima !== vista.tipo) entregar({ tipo: vista.tipo })
      } else if (vista.tipo === 'sinal') {
        const entrada = montarEntrada(vista.momentos)
        if (!entrada) return entregar({ tipo: 'esperando' })
        modelo.classificar(entrada).then(
          (probabilidades) => {
            if (!parado) entregar(interpretarSinal(probabilidades, modelo.classes, modelo.limiar))
          },
          (erro) => {
            if (parado) return
            parado = true
            aoFalhar(erro)
          },
        )
      } else if (ultima === 'longo') {
        entregar({ tipo: 'esperando' })
      }
    },
    parar() {
      parado = true
    },
  }
}
