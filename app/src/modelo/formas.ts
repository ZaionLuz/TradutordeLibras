/**
 * As letras que o modelo não aprendeu, lidas por regras de geometria: quais dedos estão esticados,
 * onde está o polegar e para onde a mão aponta. Os limites foram escolhidos olhando mãos reais das
 * outras letras (scripts/medir-formas.mjs); estas letras em si nunca foram medidas em mãos reais.
 *
 * Só x e y entram na conta: a profundidade que o detector estima é a parte menos confiável.
 */
export type Forma = 'F' | 'G' | 'M' | 'N' | 'P' | 'Q' | 'T' | 'X' | 'Y' | 'H ou K' | 'nenhum'

type Vetor = readonly [x: number, y: number]

const BASES = { indicador: 5, medio: 9, anelar: 13, minimo: 17 }

/** Um dedo reto mede 1; dobrado, a ponta fica perto da base. Entre os dois limites, não se sabe. */
const ESTICADO = 0.9
const DOBRADO = 0.7
/** O indicador do F e do T não fecha: ele se curva em volta do polegar. */
const DOBRADO_NO_POLEGAR = 0.8
/** Um gancho fica entre o dedo fechado e o esticado. */
const GANCHO = [0.42, 0.88] as const

/** Em graus, a partir da mão em pé. */
const DEITADA = [60, 120] as const
/** A partir daqui a mão está longe demais das fotos do treino para o modelo dar palpite. */
const FORA_DO_MODELO = 75

const menos = (a: Vetor, b: Vetor): Vetor => [a[0] - b[0], a[1] - b[1]]
const escalar = (a: Vetor, b: Vetor) => a[0] * b[0] + a[1] * b[1]
const tamanho = (a: Vetor) => Math.hypot(...a)
const graus = (radianos: number) => (radianos * 180) / Math.PI

/** Mede a mão a partir dos 63 números normalizados (a mão esquerda já chega espelhada). */
export function medir(entrada: readonly number[]) {
  const ponto = (i: number): Vetor => [entrada[3 * i], entrada[3 * i + 1]]
  const palma = ponto(BASES.medio)
  const escala = tamanho(palma) || 1
  // para onde a mão aponta e, a 90 graus, o lado do polegar
  const frente: Vetor = [palma[0] / escala, palma[1] / escala]
  const lado: Vetor = [-frente[1], frente[0]]

  const reta = (base: number) => {
    const caminho = [1, 2, 3].reduce((soma, i) => soma + tamanho(menos(ponto(base + i), ponto(base + i - 1))), 0)
    return tamanho(menos(ponto(base + 3), ponto(base))) / (caminho || 1)
  }
  /** Posição a partir da base do indicador: `fora` é para o lado do polegar. */
  const local = (i: number) => {
    const desde = menos(ponto(i), ponto(BASES.indicador))
    return { fora: escalar(desde, lado) / escala, acima: escalar(desde, frente) / escala }
  }
  const polegar = menos(ponto(4), ponto(2))
  return {
    inclinacao: Math.abs(graus(Math.atan2(palma[0], -palma[1]))),
    dedos: [reta(BASES.indicador), reta(BASES.medio), reta(BASES.anelar), reta(BASES.minimo)],
    polegar: {
      ...local(4),
      /** Ângulo com a mão: positivo quando abre para fora. */
      abertura: graus(Math.atan2(escalar(polegar, lado), escalar(polegar, frente))),
    },
    pontaDoIndicador: local(8),
    larguraDaPalma: tamanho(menos(ponto(BASES.indicador), ponto(BASES.minimo))) / escala,
  }
}

/** `desenho` tem um sinal por dedo, do indicador ao mindinho: 1 esticado, 0 dobrado. */
export const temOsDedos = (dedos: readonly number[], desenho: string) =>
  dedos.every((reta, i) => (desenho[i] === '1' ? reta > ESTICADO : reta < DOBRADO))

/** O indicador esticado e os outros dedos fechados ou curvos, como no D. */
export const soOIndicador = ([indicador, ...outros]: readonly number[]) =>
  indicador > ESTICADO && outros.every((reta) => reta < ESTICADO)

/** A forma que as regras reconhecem, ou null quando quem decide é o modelo. */
export function lerForma(entrada: readonly number[]): Forma | null {
  const { inclinacao, dedos, polegar, pontaDoIndicador, larguraDaPalma } = medir(entrada)
  const tem = (desenho: string) => temOsDedos(dedos, desenho)

  if (inclinacao > DEITADA[1]) {
    if (tem('1110')) return 'M'
    if (tem('1100')) return 'N'
    if (tem('1000')) return 'Q'
    return 'nenhum'
  }
  if (inclinacao > DEITADA[0]) {
    if (tem('1100')) return 'P'
    const gancho = dedos[0] > GANCHO[0] && dedos[0] < GANCHO[1]
    if (gancho && dedos.slice(1).every((reta) => reta < DOBRADO)) return 'X'
    return inclinacao > FORA_DO_MODELO ? 'nenhum' : null
  }

  const [indicador, ...outros] = dedos
  if (indicador < DOBRADO_NO_POLEGAR && outros.every((reta) => reta > ESTICADO)) {
    // no F o polegar fica por fora do indicador dobrado; no T, por dentro, junto do médio
    return polegar.fora > pontaDoIndicador.fora ? 'F' : 'T'
  }
  const polegarAberto = polegar.abertura > 15 && polegar.fora > 0.25
  if (polegarAberto && tem('0001')) return 'Y'
  // a palma visível separa a mão aberta do C, que é visto de lado
  if (polegarAberto && larguraDaPalma > 0.5 && dedos.every((reta) => reta > 0.97)) return 'nenhum'
  // com o polegar por cima dos dedos, a ponta não passa da base do indicador
  const polegarEmPe = polegar.acima > 0.17
  if (polegarEmPe && polegar.fora < 0.05 && tem('1100')) return 'H ou K'
  if (polegarEmPe && polegar.abertura < 20 && Math.abs(polegar.fora - 0.1) < 0.25 && tem('1000')) return 'G'
  return null
}
