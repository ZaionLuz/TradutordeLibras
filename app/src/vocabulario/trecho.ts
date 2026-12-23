/**
 * Recorta o sinal e o transforma na entrada da rede. Igual a treino/trecho_de_sinal.py: o teste de
 * contrato compara os dois. Mudou aqui, mude lá e suba a VERSAO_DO_TRECHO.
 */

export const VERSAO_DO_TRECHO = 1
export const PASSOS = 32
/** 20 pontos (x, y) em relação ao pulso, o pulso (x, y) e se a mão está à vista. */
export const POR_MAO = 43
/** Palmas por segundo: abaixo disso, a mão está parada. */
export const VELOCIDADE = 1.5
/** Em palmas: a mão que se mexe menos que isto está em repouso. */
const MINIMO_DA_MAO = 0.5
/** O sinal começa e termina a esta fração do caminho até o ponto mais alto. */
const ALTURA = 0.5
const MINIMO_DE_QUADROS = 5
const PONTAS = [4, 8, 12, 16, 20]

/** x e y na mesma escala (a altura da imagem vale 1), com y para baixo. */
export type Ponto2 = readonly [number, number]
export type Mao = readonly Ponto2[]

export interface Momento {
  /** Em segundos. */
  tempo: number
  /** Esquerda e direita da pessoa; null quando a mão não aparece. */
  maos: readonly [Mao | null, Mao | null]
}

const distancia = (a: Ponto2, b: Ponto2) => Math.hypot(a[0] - b[0], a[1] - b[1])
const media = (lista: number[]) => lista.reduce((soma, n) => soma + n, 0) / lista.length

function mediana(lista: number[]) {
  const ordem = lista.toSorted((a, b) => a - b)
  const meio = ordem.length >> 1
  return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2
}

/** O tamanho da palma, do pulso à base do dedo médio. */
export function medirPalma(momentos: readonly Momento[]): number | null {
  const palmas = momentos.flatMap(({ maos }) => maos.flatMap((mao) => (mao ? [distancia(mao[9], mao[0])] : [])))
  return palmas.length ? mediana(palmas) : null
}

/** Quanto as pontas dos dedos andaram, em palmas por segundo. */
export function velocidade(antes: Mao, depois: Mao, segundos: number, palma: number) {
  return media(PONTAS.map((k) => distancia(antes[k], depois[k]))) / palma / segundos
}

/** Tira a subida e a descida das mãos, que dependem de onde elas descansam. */
function aparar(momentos: readonly Momento[], inicio: number, fim: number): [number, number] {
  const alturas: [quadro: number, y: number][] = []
  for (let i = inicio; i <= fim; i++) {
    const pulsos = momentos[i].maos.flatMap((mao) => (mao ? [mao[0][1]] : []))
    if (pulsos.length) alturas.push([i, Math.min(...pulsos)]) // o menor y é a mão mais alta
  }
  const topo = Math.min(...alturas.map(([, y]) => y))
  const alta = (borda: number) => ([, y]: [number, number]) => y <= topo + (borda - topo) * ALTURA
  const a = alturas.find(alta(alturas[0][1]))![0]
  const b = alturas.findLast(alta(alturas.at(-1)![1]))![0]
  return b - a >= MINIMO_DE_QUADROS ? [a, b] : [inicio, fim]
}

/** Os 42 números da mão em cada passo, ligando com retas os momentos em que ela aparece. */
function interpolar(vistas: { tempo: number; mao: Mao }[], alvos: number[]): Ponto2[][] {
  let depois = 0
  return alvos.map((alvo) => {
    while (depois < vistas.length && vistas[depois].tempo <= alvo) depois++
    const a = vistas[Math.max(depois - 1, 0)]
    const b = vistas[Math.min(depois, vistas.length - 1)]
    const parte = b.tempo > a.tempo ? (alvo - a.tempo) / (b.tempo - a.tempo) : 0
    return a.mao.map(([x, y], k) => [x + (b.mao[k][0] - x) * parte, y + (b.mao[k][1] - y) * parte] as const)
  })
}

/** Devolve PASSOS x 86 números em sequência, ou null se nada se mexeu. */
export function montarEntrada(momentos: readonly Momento[]): Float32Array | null {
  const palma = medirPalma(momentos)
  if (palma === null) return null

  let inicio = Infinity
  let fim = -Infinity
  for (const m of [0, 1]) {
    let ultimo = -1
    momentos.forEach(({ tempo, maos }, i) => {
      const mao = maos[m]
      if (!mao) return
      if (ultimo >= 0) {
        const antes = momentos[ultimo]
        if (velocidade(antes.maos[m]!, mao, tempo - antes.tempo, palma) > VELOCIDADE) {
          inicio = Math.min(inicio, ultimo)
          fim = Math.max(fim, i)
        }
      }
      ultimo = i
    })
  }
  if (inicio > fim) return null
  ;[inicio, fim] = aparar(momentos, inicio, fim)

  const comeco = momentos[inicio].tempo
  const ultimo = momentos[fim].tempo
  const passo = (ultimo - comeco) / (PASSOS - 1)
  // o último é exato: um arredondamento diria que a mão já não está à vista
  const alvos = Array.from({ length: PASSOS }, (_, i) => (i < PASSOS - 1 ? comeco + i * passo : ultimo))
  const lidas = [0, 1].map((m) => {
    const vistas = momentos.slice(inicio, fim + 1).flatMap(({ tempo, maos }) => {
      const mao = maos[m]
      return mao ? [{ tempo, mao }] : []
    })
    if (vistas.length < 2) return null
    const eixo = (e: 0 | 1) => vistas.map(({ mao }) => mao[0][e])
    const lado = (e: 0 | 1) => Math.max(...eixo(e)) - Math.min(...eixo(e))
    if (Math.hypot(lado(0), lado(1)) / palma <= MINIMO_DA_MAO) return null
    return { pontos: interpolar(vistas, alvos), de: vistas[0].tempo, ate: vistas.at(-1)!.tempo }
  })
  const ativas = lidas.filter((lida) => lida !== null)
  if (!ativas.length) return null

  const centro = ([0, 1] as const).map((e) =>
    media(ativas.map(({ pontos }) => media(pontos.map((mao) => mao[0][e])))),
  )
  const entrada = new Float32Array(PASSOS * 2 * POR_MAO)
  lidas.forEach((lida, m) => {
    lida?.pontos.forEach((mao, passo) => {
      const base = (passo * 2 + m) * POR_MAO
      const pulso = mao[0]
      for (let k = 1; k < 21; k++) {
        entrada[base + 2 * k - 2] = (mao[k][0] - pulso[0]) / palma
        entrada[base + 2 * k - 1] = (mao[k][1] - pulso[1]) / palma
      }
      entrada[base + 40] = (pulso[0] - centro[0]) / palma
      entrada[base + 41] = (pulso[1] - centro[1]) / palma
      entrada[base + 42] = alvos[passo] >= lida.de && alvos[passo] <= lida.ate ? 1 : 0
    })
  })
  return entrada
}
