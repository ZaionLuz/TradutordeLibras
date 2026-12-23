/**
 * Mede a leitura das letras com movimento, com o app inteiro: modelo, regras, movimento e montagem.
 *
 * As mãos são reais (dados/publico/), mas o movimento é simulado: não há vídeos públicos destas
 * letras. No H e no K o polegar também é o do desenho do guia. Ou seja: isto escolhe os limites e
 * pega regressões, mas não prova o acerto com uma pessoa se mexendo.
 *
 * As notas de corte foram escritas antes da primeira medição.
 *
 * Uso, em app/:  node scripts/medir-movimento.mjs [semente do sorteio]
 */
import { readdirSync, readFileSync } from 'node:fs'
import * as ort from 'onnxruntime-web'
import { criarReconhecedor } from '../src/modelo/reconhecedor.ts'
import { SINAIS } from '../src/sinais/sinais.ts'
import { montar, MONTAGEM_VAZIA } from '../src/texto/montagem.ts'

const ACERTO_MINIMO = 90 // % das letras com movimento
const ENGANO_MAXIMO = 0.5 // % de movimentos lidos onde não houve nenhum
const POR_CASO = 300

const raiz = new URL('../../', import.meta.url)
const pasta = new URL('dados/publico/', raiz)
const arquivos = readdirSync(pasta).filter((nome) => nome.endsWith('.json'))
if (!arquivos.length) throw new Error('Não há pontos em dados/publico/: veja docs/datasets.md')
const amostras = arquivos.flatMap((nome) => JSON.parse(readFileSync(new URL(nome, pasta), 'utf8')).amostras)

ort.env.wasm.numThreads = 1
const { classes, limiar } = JSON.parse(readFileSync(new URL('treino/saida/letras.json', raiz), 'utf8'))
const sessao = await ort.InferenceSession.create(readFileSync(new URL('treino/saida/letras.onnx', raiz)))
let calculando = null
const classificar = (entrada) => {
  calculando = sessao
    .run({ pontos: new ort.Tensor('float32', Float32Array.from(entrada), [1, 63]) })
    .then((saida) => saida.probabilidades.data)
  return calculando
}

// sorteio repetível
let semente = Number(process.argv[2] ?? 11)
const sortear = (de = 0, ate = 1) => {
  semente = (semente * 1664525 + 1013904223) % 4294967296
  return de + ((ate - de) * semente) / 4294967296
}
const normal = (desvio) => desvio * Math.sqrt(-2 * Math.log(sortear(1e-9, 1))) * Math.cos(sortear(0, 2 * Math.PI))
const escolher = (lista) => lista[Math.floor(sortear(0, lista.length))]

/** Os pontos em tamanhos de mão, com o pulso na origem. */
function emUnidades({ letra, mao, largura, altura, pontos }) {
  const px = pontos.map(([x, y, z]) => [x * largura, y * altura, z * largura])
  const escala = Math.hypot(px[9][0] - px[0][0], px[9][1] - px[0][1])
  return { letra, mao, pontos: px.map((p) => p.map((valor, eixo) => (valor - px[0][eixo]) / escala)) }
}
const maos = {}
for (const amostra of amostras) (maos[amostra.letra] ??= []).push(emUnidades(amostra))

/** A mão real de um V com o polegar do guia no lugar: não há fotos de H e K. */
function comPolegarDoK(mao) {
  const espelho = mao.mao === 'esquerda' ? 1 : -1
  const pontos = mao.pontos.map((ponto, i) => {
    if (i < 1 || i > 4) return ponto
    const [x, y] = SINAIS.K.pontos[i]
    return [espelho * x, -y, mao.pontos[5][2]]
  })
  return { ...mao, letra: 'K', pontos }
}
maos.K = maos.V.map(comPolegarDoK)

const girar = ([x, y, z], angulo) => [x * Math.cos(angulo) - y * Math.sin(angulo), x * Math.sin(angulo) + y * Math.cos(angulo), z]
const virar = ([x, y, z], angulo) => [x * Math.cos(angulo) + z * Math.sin(angulo), y, z * Math.cos(angulo) - x * Math.sin(angulo)]
const misturar = (a, b, t) => a.map((ponto, i) => ponto.map((valor, eixo) => valor + (b[i][eixo] - valor) * t))
/** A mão acelera e freia. */
const suave = (t) => t * t * (3 - 2 * t)

/** Passa as cenas pelo app. Uma cena é { ms, mao(t) → pontos ou null }. Devolve o texto escrito. */
async function filmar(cenas, lado, { fps, ruido }) {
  let montagem = MONTAGEM_VAZIA
  const movimentos = []
  const reconhecedor = criarReconhecedor({ classes, limiar, classificar }, (leitura, agora) => {
    if (leitura.tipo === 'movimento') {
      movimentos.push(leitura.letra)
      montagem = montar(montagem, leitura)
    } else {
      montagem = montar(montagem, { tipo: 'leitura', letra: leitura.tipo === 'letra' ? leitura.letra : null, agora })
    }
  }, (erro) => { throw erro })
  // ninguém segura a mão totalmente parada
  const [fase, ritmo, balanco] = [sortear(0, 6), sortear(0.4, 0.9), sortear(0.02, 0.06)]
  let agora = 0
  for (const { ms, mao } of cenas) {
    const quadros = Math.round((ms * fps) / 1000)
    for (let i = 1; i <= quadros; i++) {
      agora += 1000 / fps
      const vistos = mao(i / quadros)
      const angulo = fase + 2 * Math.PI * ritmo * (agora / 1000)
      const [bx, by] = [balanco * Math.sin(angulo), balanco * Math.cos(0.7 * angulo)]
      const pontos = vistos?.map(([x, y, z]) => [
        0.5 + ((x + bx + normal(ruido)) * 90) / 640,
        0.55 + ((y + by + normal(ruido)) * 90) / 480,
        ((z + normal(ruido)) * 90) / 640,
      ])
      calculando = null
      reconhecedor.receber(pontos ? { largura: 640, altura: 480, mao: lado, pontos } : null, agora)
      if (calculando) await calculando
      await null // a leitura do modelo chega antes do próximo quadro
      await null
    }
  }
  return { texto: montagem.texto, movimentos: movimentos.join('') }
}

const mover = (pontos, [dx, dy]) => pontos.map(([x, y, z]) => [x + dx, y + dy, z])
const parada = (pontos, ms = 450) => ({ ms, mao: () => pontos })
/** Percorre os cantos, com o tempo dividido pelo tamanho de cada traço. */
function seguir(cantos) {
  const tamanhos = cantos.slice(1).map((p, i) => Math.hypot(p[0] - cantos[i][0], p[1] - cantos[i][1]))
  const total = tamanhos.reduce((a, b) => a + b)
  return (t) => {
    let [falta, i] = [t * total, 0]
    while (i < tamanhos.length - 1 && falta > tamanhos[i]) falta -= tamanhos[i++]
    const parte = Math.min(1, falta / tamanhos[i])
    return [0, 1].map((e) => cantos[i][e] + (cantos[i + 1][e] - cantos[i][e]) * parte)
  }
}
const lado = () => (sortear() < 0.5 ? -1 : 1)

/** Cada letra com movimento, feita de um jeito diferente a cada vez. */
const MOVIMENTOS = {
  J(pontos) {
    const [descida, gancho, raio, para] = [sortear(0.8, 2), sortear(0.4, 0.9), sortear(0.1, 0.35), lado()]
    const torto = sortear(-0.2, 0.2) * descida
    const cantos = [[0, 0], [torto, descida - raio], [torto + para * raio * 0.3, descida - raio * 0.3], [torto + para * raio, descida], [torto + para * gancho, descida - sortear(0, 0.3)]]
    const caminho = seguir(cantos)
    const inclina = para * sortear(0, 0.45)
    const mao = (t) => mover(pontos.map((p) => girar(p, inclina * t)), caminho(suave(t)))
    return [{ ms: sortear(500, 1800), mao }, parada(mao(1), 400)]
  },
  Z(pontos) {
    const [largura, altura, para] = [sortear(0.5, 1.5), sortear(0.5, 1.5), lado()]
    const torto = () => sortear(-0.12, 0.12) * largura
    const caminho = seguir([[0, 0], [para * largura, torto()], [para * sortear(-0.1, 0.1), altura], [para * largura * sortear(0.8, 1.2), altura + torto()]])
    const mao = (t) => mover(pontos, caminho(suave(t)))
    return [{ ms: sortear(800, 2300), mao }, parada(mao(1), 400)]
  },
  Ç(pontos) {
    const [ritmo, segundos, jeito, para] = [sortear(2.5, 5), 1.6, sortear(), lado()]
    const [passo, giro] = [sortear(0.12, 0.3), sortear(0.1, 0.25)]
    const mao = (t) => {
      const onda = Math.sin(2 * Math.PI * ritmo * segundos * t)
      if (jeito < 0.4) return mover(pontos, [passo * onda, 0])
      if (jeito < 0.6) return mover(pontos, [0, passo * onda])
      return pontos.map((p) => girar(p, para * giro * onda))
    }
    return [{ ms: segundos * 1000, mao }]
  },
  K(pontos) {
    const subida = sortear(0.7, 1.8)
    const caminho = seguir([[0, 0], [sortear(-0.25, 0.25) * subida, -subida]])
    const mao = (t) => mover(pontos, caminho(suave(t)))
    return [{ ms: sortear(400, 1300), mao }, parada(mao(1), 400)]
  },
  H(pontos) {
    const angulo = lado() * sortear(1.6, Math.PI)
    const mao = (t) => pontos.map((p) => virar(p, angulo * suave(t)))
    return [{ ms: sortear(400, 1300), mao }, parada(mao(1), 400)]
  },
}
const PARTIDA = { J: 'I', Z: 'D', Ç: 'C', K: 'K', H: 'K' }

const pct = (parte, total) => `${((100 * parte) / total).toFixed(1).replace('.', ',')}%`
let reprovou = false
const conferir = (passou) => {
  if (!passou) reprovou = true
  return passou ? 'passou' : 'REPROVADO'
}

const CAMERAS = [
  { nome: '30 quadros/s', fps: 30, ruido: 0.01 },
  { nome: '15 quadros/s, pontos tremendo', fps: 15, ruido: 0.02 },
]
console.log(`Letras com movimento: ${POR_CASO} vezes cada (mínimo ${ACERTO_MINIMO}%)\n`)
console.log('| Letra | Câmera | Só a letra certa no texto | Leu outro movimento | Não leu | |\n|---|---|---|---|---|---|')
for (const letra of ['Ç', 'H', 'J', 'K', 'Z']) {
  for (const camera of CAMERAS) {
    let [certas, perdidas] = [0, 0]
    const outros = []
    for (let i = 0; i < POR_CASO; i++) {
      const { mao, pontos } = escolher(maos[PARTIDA[letra]])
      const { texto, movimentos } = await filmar([parada(pontos, sortear(350, 1500)), ...MOVIMENTOS[letra](pontos)], mao, camera)
      if (texto === letra) certas++
      else if (movimentos && movimentos !== letra) outros.push(movimentos)
      else perdidas++
    }
    console.log(`| ${letra} | ${camera.nome} | ${pct(certas, POR_CASO)} | ${outros.length} ${outros.join(' ')} | ${perdidas} | ${conferir((100 * certas) / POR_CASO >= ACERTO_MINIMO)} |`)
  }
}

const REAIS = classes.filter((classe) => classe !== 'nenhum')
const sair = { ms: 500, mao: () => null }
/** Uma mão de cada letra, com a mesma chance para todas. */
const todas = [...REAIS, 'K'].flatMap((letra) => Array.from({ length: 200 }, () => escolher(maos[letra])))
/** Situações comuns, sem nenhum movimento de letra. */
const NEGATIVOS = {
  'segurar uma letra por 4 s': () => {
    const mao = escolher(todas)
    return { lado: mao.mao, cenas: [parada(mao.pontos, 4000)] }
  },
  'passar de uma letra para outra': () => {
    const de = escolher(todas)
    const para = escolher(todas.filter((mao) => mao.mao === de.mao))
    const longe = [sortear(-1.2, 1.2), sortear(-1.2, 1.2)]
    const caminho = seguir([[0, 0], [longe[0] * sortear(0, 1), longe[1] * sortear(0, 1)], longe])
    const mao = (t) => mover(misturar(de.pontos, para.pontos, suave(t)), caminho(suave(t)))
    return { lado: de.mao, cenas: [parada(de.pontos, 1300), { ms: sortear(250, 900), mao }, parada(mao(1), 1500)] }
  },
  'abaixar a mão até sair da imagem': () => {
    const { mao: qual, pontos } = escolher(maos[escolher(['I', 'C', 'D', 'L', 'K'])])
    const [lateral, curva] = [sortear(-1.5, 1.5), sortear(0.5, 2)]
    const mao = (t) => mover(pontos.map((p) => girar(p, 0.4 * lateral * t)), [lateral * suave(t) ** curva, 3 * suave(t)])
    return { lado: qual, cenas: [parada(pontos, 1300), { ms: sortear(300, 900), mao }, sair] }
  },
  'abaixar a mão e descansar, ainda na imagem': () => {
    const { mao: qual, pontos } = escolher(maos[escolher(['I', 'C', 'D', 'L', 'K'])])
    const [descida, lateral, curva] = [sortear(0.5, 1.8), sortear(-1, 1), sortear(0.5, 2)]
    const mao = (t) => mover(pontos.map((p) => girar(p, 0.5 * lateral * t)), [lateral * suave(t) ** curva, descida * suave(t)])
    return { lado: qual, cenas: [parada(pontos, 1300), { ms: sortear(300, 900), mao }, parada(mao(1), 900), sair] }
  },
  'levantar a mão até a posição': () => {
    const { mao: qual, pontos } = escolher(todas)
    const lateral = sortear(-1, 1)
    const mao = (t) => mover(pontos, [lateral * (1 - suave(t)), 2 * (1 - suave(t))])
    return { lado: qual, cenas: [{ ms: sortear(300, 900), mao }, parada(pontos, 1500)] }
  },
}
console.log(`\nSem movimento de letra: ${POR_CASO * CAMERAS.length} vezes cada (máximo ${ENGANO_MAXIMO}%)\n`)
console.log('| Situação | Movimentos lidos por engano | Quais | |\n|---|---|---|---|')
for (const [situacao, criar] of Object.entries(NEGATIVOS)) {
  const quais = {}
  let enganos = 0
  for (const camera of CAMERAS) {
    for (let i = 0; i < POR_CASO; i++) {
      const { lado: qual, cenas } = criar()
      const { movimentos } = await filmar(cenas, qual, camera)
      if (!movimentos) continue
      enganos++
      quais[movimentos] = (quais[movimentos] ?? 0) + 1
    }
  }
  const total = POR_CASO * CAMERAS.length
  const lista = Object.entries(quais).map(([letra, vezes]) => `${letra}: ${vezes}`).join(', ')
  console.log(`| ${situacao} | ${enganos} de ${total} (${pct(enganos, total)}) | ${lista} | ${conferir((100 * enganos) / total <= ENGANO_MAXIMO)} |`)
}
process.exitCode = reprovou ? 1 : 0
