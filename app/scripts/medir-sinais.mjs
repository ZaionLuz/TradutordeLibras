// Passa as gravações do conjunto, quadro a quadro, pelo mesmo código que lê a câmera. Cada pessoa é
// lida pela rede que não a viu no treino. Os pontos vêm prontos: o detector do navegador não é testado.
// Antes: python exemplos_de_sinais.py --gravacoes <pasta>, dentro de treino/.
// Uso: node scripts/medir-sinais.mjs <pasta> [de quantos em quantos quadros ler: 1 ou 2]
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as ort from 'onnxruntime-web/wasm'
import { criarLeitorDeSinais } from '../src/vocabulario/leitor.ts'
import { lerMetadadosDosSinais } from '../src/vocabulario/metadados.ts'

const [pasta, passo = '1'] = process.argv.slice(2)
const saida = fileURLToPath(new URL('../../treino/saida/', import.meta.url))
const metadados = lerMetadadosDosSinais(readFileSync(join(saida, 'sinais.json'), 'utf8'))
const indice = JSON.parse(readFileSync(join(pasta, 'indice.json'), 'utf8'))
const bytes = readFileSync(join(pasta, 'pontos.bin'))
const pontos = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))
ort.env.wasm.numThreads = 1

const redes = {}
for (const pessoa of new Set(indice.map((g) => g.pessoa))) {
  redes[pessoa] = await ort.InferenceSession.create(readFileSync(join(saida, 'sinais-sem-cada-pessoa', `${pessoa}.onnx`)))
}

function lerMao(inicio) {
  if (Number.isNaN(pontos[inicio])) return null
  return Array.from({ length: 21 }, (_, k) => [pontos[inicio + 2 * k], pontos[inicio + 2 * k + 1]])
}

const conta = { certos: 0, trocados: 0, semResposta: 0, divididos: 0, conhecidos: 0, desconhecidos: 0, aceitos: 0 }
let inicio = 0
for (const { sinal, conhecido, pessoa, quadros } of indice) {
  const lidos = []
  const esperas = []
  const classificar = (entrada) => {
    const conta = redes[pessoa]
      .run({ trecho: new ort.Tensor('float32', entrada, [1, 32, 86]) })
      .then((s) => s.probabilidades.data)
    esperas.push(conta)
    return conta
  }
  const leitor = criarLeitorDeSinais(
    { ...metadados, classificar },
    (leitura) => leitura.tipo === 'sinal' && lidos.push(leitura.sinal),
    (erro) => {
      throw erro
    },
  )
  let tempo = 0
  for (let q = 0; q < quadros; q += Number(passo)) {
    const base = inicio + q * 84
    tempo = q / 30
    leitor.receber({ tempo, maos: [lerMao(base), lerMao(base + 42)] })
  }
  // a gravação acaba logo depois do sinal: na câmera, viria a pausa
  for (let i = 1; i <= 24; i++) leitor.receber({ tempo: tempo + i / 30, maos: [null, null] })
  await Promise.all(esperas)
  await new Promise((pronto) => setTimeout(pronto))
  inicio += quadros * 84

  if (!conhecido) {
    conta.desconhecidos++
    if (lidos.length) conta.aceitos++
    continue
  }
  conta.conhecidos++
  if (esperas.length > 1) conta.divididos++
  if (!lidos.length) conta.semResposta++
  else if (lidos.length === 1 && lidos[0] === sinal) conta.certos++
  else conta.trocados++
}

const pc = (parte, total) => `${((100 * parte) / total).toFixed(1).replace('.', ',')}%`
console.log(`${conta.conhecidos} gravações de ${metadados.sinais.length} sinais, limiar ${metadados.limiar}`)
console.log(`certos ${pc(conta.certos, conta.conhecidos)}, errados ${pc(conta.trocados, conta.conhecidos)}, sem resposta ${pc(conta.semResposta, conta.conhecidos)}`)
console.log(`lidas em mais de um pedaço: ${conta.divididos}`)
console.log(`${conta.desconhecidos} gravações de sinais desconhecidos: ${pc(conta.aceitos, conta.desconhecidos)} aceitas por engano`)
