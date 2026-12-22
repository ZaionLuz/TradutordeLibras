import type { Quadro } from '../maos/quadro.ts'
import type { Modelo } from './carregar.ts'
import { interpretar, type Leitura } from './interpretar.ts'
import { normalizar } from './normalizar.ts'

/**
 * Liga os quadros da câmera ao modelo, uma conta por vez: o quadro que chega com o modelo
 * ocupado é descartado, e um resultado que chega depois de a mão sumir (ou depois de parar)
 * é ignorado.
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
      if (ocupado) return
      ocupado = true
      const minha = vez
      modelo
        .classificar(normalizar(quadro))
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
