import type { Dedo, PontoDaPose, Posicao, Sinal } from './sinais.ts'

/** Qual ponto é a base de cada dedo e a grossura do traço, na unidade da pose. */
const DEDOS: Record<Dedo, { base: number; grossura: number }> = {
  polegar: { base: 1, grossura: 0.27 },
  indicador: { base: 5, grossura: 0.25 },
  medio: { base: 9, grossura: 0.255 },
  anelar: { base: 13, grossura: 0.245 },
  minimo: { base: 17, grossura: 0.215 },
}
export const GROSSURA_DA_PALMA = 0.27
/** O vão, na cor do fundo, que separa um dedo do que está atrás dele. */
export const VAO = 0.04
/** O vão só começa depois disto, para o dedo continuar preso à palma. */
const SEM_VAO = 0.3
const MARGEM = 0.06
const TOPO = 2.36
const LINHA_DE_BASE = -0.5
/** O braço passa da linha de base: aparece quando o desenho não é recortado. */
const FIM_DO_BRACO = -3
export const GROSSURA_DA_SETA = 0.085
const PONTA_DA_SETA = 0.21

/** A altura do pulso de uma mão deitada: ela fica no meio do desenho. */
const MEIO = (TOPO + LINHA_DE_BASE) / 2
/** Leva a pose, escrita com a mão em pé, para a posição do sinal. `matriz` faz o mesmo no SVG. */
const POSICOES: Record<Posicao, { levar: (ponto: PontoDaPose) => PontoDaPose; matriz?: string }> = {
  'em-pe': { levar: (ponto) => ponto },
  // de cabeça para baixo e vista por trás: a esquerda continua à esquerda
  pendurada: { levar: ([x, y]) => [x, 2 * MEIO - y], matriz: `matrix(1 0 0 -1 0 ${-2 * MEIO})` },
  // um quarto de volta: o indicador fica em cima
  deitada: { levar: ([x, y]) => [y, MEIO - x], matriz: `matrix(0 1 -1 0 0 ${-MEIO})` },
}

/** Os 21 pontos como aparecem na tela. */
export const naPosicao = ({ pontos, posicao }: Pick<Sinal, 'pontos' | 'posicao'>) =>
  pontos.map(POSICOES[posicao].levar)

const n = (valor: number) => Number(valor.toFixed(3))
/** Coordenadas do SVG, em que o y cresce para baixo. */
const xy = ([x, y]: PontoDaPose) => `${n(x)} ${n(-y)}`

/** Um ponto a `distancia` de `de`, no caminho até `ate`. */
function rumo(de: PontoDaPose, ate: PontoDaPose, distancia: number): PontoDaPose {
  const [dx, dy] = [ate[0] - de[0], ate[1] - de[1]]
  const passo = distancia / Math.hypot(dx, dy)
  return [de[0] + dx * passo, de[1] + dy * passo]
}

const distancia = (a: PontoDaPose, b: PontoDaPose) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** Liga os pontos com as juntas curvas. Num dedo dobrado sobre si mesmo, a junta fica inteira. */
function tracado(pontos: readonly PontoDaPose[]): string {
  let d = `M${xy(pontos[0])}`
  for (let i = 1; i < pontos.length - 1; i++) {
    const [antes, junta, depois] = [pontos[i - 1], pontos[i], pontos[i + 1]]
    const voltou =
      (junta[0] - antes[0]) * (depois[0] - junta[0]) + (junta[1] - antes[1]) * (depois[1] - junta[1]) < 0
    if (voltou) {
      d += `L${xy(junta)}`
      continue
    }
    const curva = (outro: PontoDaPose) => rumo(junta, outro, distancia(junta, outro) * 0.45)
    d += `L${xy(curva(antes))}Q${xy(junta)} ${xy(curva(depois))}`
  }
  return `${d}L${xy(pontos[pontos.length - 1])}`
}

/** O braço, que se abre em curva até a junta do polegar e a base do mindinho. */
function braco(pontos: readonly PontoDaPose[]): string {
  const [pulso, polegar, minimo] = [pontos[0], pontos[2], pontos[17]]
  const raio = GROSSURA_DA_PALMA / 2
  // a borda da palma fica a um raio da linha que liga os pontos
  const borda = (ponto: PontoDaPose, lado: 1 | -1, ate: number) => {
    const [dx, dy] = [ponto[0] - pulso[0], ponto[1] - pulso[1]]
    const tamanho = Math.hypot(dx, dy)
    const fora: PontoDaPose = [(lado * dy * raio) / tamanho, (-lado * dx * raio) / tamanho]
    const fim: PontoDaPose = [ponto[0] * ate + fora[0], ponto[1] * ate + fora[1]]
    return { fim, controle: rumo(fim, [pulso[0] + fora[0], pulso[1] + fora[1]], tamanho * 0.35) }
  }
  // com o polegar dobrado a junta é curva: a borda para antes, para não sobrar uma ponta
  const dobrado = pontos[3][0] > polegar[0]
  const [esquerda, direita] = [borda(polegar, -1, dobrado ? 0.75 : 1), borda(minimo, 1, 0.75)]
  return [
    `M-.24 ${-FIM_DO_BRACO}L-.24 .5L-.21 .15`,
    `C-.21 0 ${xy(esquerda.controle)} ${xy(esquerda.fim)}`,
    `L${xy(polegar)}L${xy(minimo)}L${xy(direita.fim)}`,
    `C${xy(direita.controle)} .22 -.1 .23 .15`,
    `L.26 .5L.26 ${-FIM_DO_BRACO}Z`,
  ].join('')
}

/** As duas pernas da ponta da seta, no fim do traço. */
function pontaDaSeta(traco: readonly PontoDaPose[]): string {
  const [antes, fim] = traco.slice(-2)
  const angulo = Math.atan2(fim[1] - antes[1], fim[0] - antes[0])
  const perna = (abertura: number): PontoDaPose => [
    fim[0] - PONTA_DA_SETA * Math.cos(angulo + abertura),
    fim[1] - PONTA_DA_SETA * Math.sin(angulo + abertura),
  ]
  return `M${xy(perna(0.7))}L${xy(fim)}L${xy(perna(-0.7))}`
}

/** Transforma os pontos de um sinal nos traços do SVG. */
export function desenhar({ pontos, ordem, posicao, movimento }: Omit<Sinal, 'comoFazer'>) {
  const palma = [0, 1, 5, 9, 13, 17].map((i) => pontos[i])
  const naTela = naPosicao({ pontos, posicao })
  const larguras = [
    // o braço
    posicao === 'deitada' ? [LINHA_DE_BASE + MARGEM] : [-0.26, 0.28],
    ...[0, 1, 5, 9, 13, 17].map((i) => [naTela[i][0] - GROSSURA_DA_PALMA / 2, naTela[i][0] + GROSSURA_DA_PALMA / 2]),
    ...ordem.flatMap((nome) => {
      const { base, grossura } = DEDOS[nome]
      return naTela.slice(base, base + 4).map(([x]) => [x - grossura / 2, x + grossura / 2])
    }),
    ...(movimento?.tracos ?? []).flat().map(([x]) => [x - PONTA_DA_SETA * 0.8, x + PONTA_DA_SETA * 0.8]),
  ].flat()
  const x = Math.min(...larguras) - MARGEM

  return {
    // cada letra tem a sua largura e todas têm a mesma altura, como os tipos de uma fonte
    caixa: {
      x: n(x),
      y: -TOPO,
      largura: n(Math.max(...larguras) + MARGEM - x),
      altura: n(TOPO - LINHA_DE_BASE),
    },
    matriz: POSICOES[posicao].matriz,
    seta: movimento?.tracos.map((traco) => tracado(traco) + (movimento.tremor ? '' : pontaDaSeta(traco))).join(''),
    braco: braco(pontos),
    palma: `M${palma.map(xy).join('L')}Z`,
    dedos: ordem.map((nome) => {
      const { base, grossura } = DEDOS[nome]
      const juntas = pontos.slice(base, base + 4)
      const falange = distancia(juntas[0], juntas[1])
      const comeco = nome === 'polegar' ? [] : [rumo(juntas[0], juntas[1], Math.min(SEM_VAO, falange * 0.9))]
      return { nome, grossura, d: tracado(juntas), vao: tracado([...comeco, ...juntas.slice(1)]), ponta: juntas[3] }
    }),
  }
}
