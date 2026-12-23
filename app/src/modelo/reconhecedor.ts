import type { Quadro } from '../maos/quadro.ts'
import type { Modelo } from './carregar.ts'
import { lerForma, type Forma } from './formas.ts'
import { interpretar, type Leitura } from './interpretar.ts'
import { normalizar } from './normalizar.ts'

function leituraDaForma(forma: Forma): Leitura {
  if (forma === 'nenhum') return { tipo: 'nenhum' }
  if (forma === 'H ou K') return { tipo: 'falta-movimento' }
  return { tipo: 'letra', letra: forma, confianca: null }
}

/**
 * Transforma os quadros da câmera em leituras. As regras respondem primeiro, só pelas letras que o
 * modelo não aprendeu; o resto vai para o modelo, uma conta por vez: o quadro que chega com ele
 * ocupado é descartado, e um resultado que chega depois de a mão sumir ou mudar é ignorado.
 */
export function criarReconhecedor(
  modelo: Pick<Modelo, 'classes' | 'limiar' | 'classificar'>,
  aoLer: (leitura: Leitura) => void,
  aoFalhar: (erro: unknown) => void,
) {
  let ocupado = false
  let parado = false
  let vez = 0 // muda quando o que está em andamento deixa de valer

  return {
    receber(quadro: Quadro | null) {
      if (parado) return
      if (!quadro) {
        vez++
        aoLer({ tipo: 'sem-mao' })
        return
      }
      const entrada = normalizar(quadro)
      const forma = lerForma(entrada)
      if (forma && !(modelo.classes as readonly string[]).includes(forma)) {
        vez++
        aoLer(leituraDaForma(forma))
        return
      }
      if (ocupado) return
      ocupado = true
      const minha = vez
      modelo
        .classificar(entrada)
        .then((probabilidades) => {
          if (minha === vez) aoLer(interpretar(probabilidades, modelo.classes, modelo.limiar))
        })
        .catch((erro) => {
          if (parado) return
          parado = true
          aoFalhar(erro)
        })
        .finally(() => {
          ocupado = false
        })
    },
    parar() {
      parado = true
      vez++
    },
  }
}
