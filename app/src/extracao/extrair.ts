// Roda na página aberta por scripts/extrair-pontos.mjs: acha a mão em cada foto, com o mesmo
// detector do app, e devolve só os pontos.
import { quadroDoResultado } from '../maos/quadro.ts'
import { criarDetector } from '../maos/useDetectorDeMaos.ts'
import {
  emBlocos,
  LETRAS_COM_O_MESMO_SINAL,
  montarArquivoDoConjunto,
  type AmostraDeFoto,
} from './conjunto.ts'

const andamento = document.getElementById('andamento')!

async function extrair() {
  const fotos: Record<string, string[]> = await (await fetch('/conjunto/lista')).json()
  const detector = await criarDetector('IMAGE')
  const amostras: AmostraDeFoto[] = []
  const resumo = []

  for (const letra of LETRAS_COM_O_MESMO_SINAL) {
    const conta = { letra, fotos: 0, direita: 0, esquerda: 0 }
    for (const { nome, gravacao } of emBlocos(letra, fotos[letra] ?? [])) {
      const imagem = await createImageBitmap(
        await (await fetch(`/conjunto/foto/${letra}/${nome}`)).blob(),
      )
      const quadro = quadroDoResultado(detector.detect(imagem), imagem.width, imagem.height)
      imagem.close()
      conta.fotos++
      if (quadro) {
        conta[quadro.mao]++
        amostras.push({ letra, gravacao, ...quadro })
      }
      if (conta.fotos % 50 === 0) andamento.textContent = `Letra ${letra}: ${conta.fotos} fotos…`
    }
    resumo.push(conta)
  }
  detector.close()

  const arquivo = montarArquivoDoConjunto(amostras, new Date())
  const resposta = await fetch('/conjunto/pontos', {
    method: 'POST',
    body: JSON.stringify({ arquivo, resumo }),
  })
  andamento.textContent = await resposta.text()
}

extrair().catch((erro) => {
  andamento.textContent = `Falhou: ${erro}`
  void fetch('/conjunto/erro', { method: 'POST', body: String(erro) })
})
