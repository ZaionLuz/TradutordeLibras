import type { Quadro } from '../maos/quadro.ts'
import { criarLeitorDeMovimento } from '../movimento/movimento.ts'
import type { Letra } from '../reconhecimento/alfabeto.ts'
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
 * Transforma os quadros da câmera em leituras. O movimento vê todos os quadros. Se ele não terminou
 * uma letra, as regras respondem, só pelas letras que o modelo não aprendeu; o resto vai para o
 * modelo, uma conta por vez: o quadro que chega com ele ocupado é descartado, e um resultado que
 * chega depois de a mão sumir ou mudar é ignorado.
 */
export function criarReconhecedor(
  modelo: Pick<Modelo, 'classes' | 'limiar' | 'classificar'>,
  aoLer: (leitura: Leitura, agora: number) => void,
  aoFalhar: (erro: unknown) => void,
) {
  let ocupado = false
  let parado = false
  let vez = 0 // muda quando o que está em andamento deixa de valer
  let doModelo: Letra | null = null
  const movimento = criarLeitorDeMovimento()

  /** No meio de um movimento, a letra parada não conta. */
  const entregar = (leitura: Leitura, agora: number) => {
    if (!movimento.segura(leitura.tipo === 'letra' ? leitura.letra : null)) aoLer(leitura, agora)
  }
  /** Entrega sem o modelo: o que ele estiver calculando deixa de valer. */
  const responder = (leitura: Leitura, agora: number) => {
    vez++
    doModelo = null
    entregar(leitura, agora)
  }

  return {
    receber(quadro: Quadro | null, agora = performance.now()) {
      if (parado) return
      const entrada = quadro && normalizar(quadro)
      const forma = entrada && lerForma(entrada)
      const lido = movimento.ver(entrada && { quadro, entrada, forma, letra: doModelo }, agora)
      if (lido) {
        vez++
        aoLer({ tipo: 'movimento', ...lido }, agora)
        return
      }
      if (!entrada) return responder({ tipo: 'sem-mao' }, agora)
      if (forma && !(modelo.classes as readonly string[]).includes(forma)) {
        return responder(leituraDaForma(forma), agora)
      }
      if (ocupado) return
      ocupado = true
      const minha = vez
      modelo
        .classificar(entrada)
        .then((probabilidades) => {
          if (minha !== vez) return
          const leitura = interpretar(probabilidades, modelo.classes, modelo.limiar)
          doModelo = leitura.tipo === 'letra' ? leitura.letra : null
          entregar(leitura, agora)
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
