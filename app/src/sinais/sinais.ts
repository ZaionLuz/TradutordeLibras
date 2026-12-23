/**
 * Os sinais que o app ensina a fazer. Cada pose foi desenhada para este projeto, olhando como o
 * sinal é feito: não é uma amostra de ninguém.
 *
 * São os mesmos 21 pontos que o detector encontra. Unidade: a distância do pulso à base do dedo
 * médio. O pulso fica na origem e o y cresce para cima. É a mão direita como ela aparece no
 * espelho da câmera, com o polegar à esquerda.
 */
export type PontoDaPose = readonly [x: number, y: number]
export type Dedo = 'polegar' | 'indicador' | 'medio' | 'anelar' | 'minimo'

export interface Sinal {
  comoFazer: string
  pontos: readonly PontoDaPose[]
  /** Do dedo mais longe ao mais perto de quem olha. Um dedo escondido atrás de outro fica de fora. */
  ordem: readonly Dedo[]
}

type Tres = readonly [PontoDaPose, PontoDaPose, PontoDaPose]
/** Pulso, começo do polegar e a base de cada dedo. */
type Palma = readonly [PontoDaPose, PontoDaPose, PontoDaPose, PontoDaPose, PontoDaPose, PontoDaPose]
type Dedos = Record<Exclude<Dedo, 'polegar'>, Tres>

const DE_FRENTE: Palma = [[0, 0], [-0.26, 0.3], [-0.3, 0.97], [-0.03, 1], [0.23, 0.95], [0.46, 0.83]]
const DE_LADO: Palma = [[0, 0], [-0.17, 0.33], [0.04, 0.98], [0.1, 0.99], [0.15, 0.95], [0.19, 0.87]]

const FECHADOS: Dedos = {
  indicador: [[-0.31, 1.3], [-0.3, 0.92], [-0.29, 0.74]],
  medio: [[-0.04, 1.36], [-0.03, 0.94], [-0.03, 0.73]],
  anelar: [[0.23, 1.29], [0.23, 0.9], [0.22, 0.7]],
  minimo: [[0.48, 1.11], [0.47, 0.8], [0.45, 0.64]],
}
const ESTICADOS: Dedos = {
  indicador: [[-0.31, 1.5], [-0.31, 1.81], [-0.31, 2.05]],
  medio: [[-0.03, 1.57], [-0.03, 1.92], [-0.03, 2.18]],
  anelar: [[0.24, 1.49], [0.24, 1.83], [0.24, 2.08]],
  minimo: [[0.5, 1.22], [0.5, 1.47], [0.5, 1.68]],
}
/** O polegar dobrado por cima dos dedos que estão fechados. */
const POLEGAR_POR_CIMA: Tres = [[-0.5, 0.58], [-0.24, 0.86], [0.1, 0.96]]

const POLEGAR_NA_FRENTE: readonly Dedo[] = ['minimo', 'anelar', 'medio', 'indicador', 'polegar']
const POLEGAR_ATRAS: readonly Dedo[] = ['polegar', 'minimo', 'anelar', 'medio', 'indicador']

function sinal(comoFazer: string, palma: Palma, polegar: Tres, dedos: Dedos, ordem = POLEGAR_NA_FRENTE): Sinal {
  const [pulso, comeco, indicador, medio, anelar, minimo] = palma
  // na ordem dos pontos do MediaPipe: pulso, polegar e depois cada dedo, da base à ponta
  const pontos = [
    pulso,
    comeco, ...polegar,
    indicador, ...dedos.indicador,
    medio, ...dedos.medio,
    anelar, ...dedos.anelar,
    minimo, ...dedos.minimo,
  ]
  return { comoFazer, pontos, ordem }
}

export const SINAIS = {
  A: sinal(
    'Feche a mão e encoste o polegar no lado do indicador.',
    DE_FRENTE, [[-0.54, 0.6], [-0.62, 0.95], [-0.6, 1.27]], FECHADOS, POLEGAR_ATRAS,
  ),
  B: sinal(
    'Quatro dedos esticados e juntos. O polegar dobra na frente da palma.',
    DE_FRENTE, [[-0.48, 0.54], [-0.18, 0.68], [0.13, 0.7]], ESTICADOS,
  ),
  C: sinal(
    'De lado, curve os dedos e o polegar, sem encostar as pontas.',
    DE_LADO, [[-0.42, 0.5], [-0.72, 0.57], [-1, 0.68]],
    {
      indicador: [[-0.14, 1.42], [-0.5, 1.55], [-0.84, 1.45]],
      medio: [[-0.1, 1.44], [-0.48, 1.54], [-0.82, 1.42]],
      anelar: [[-0.06, 1.36], [-0.44, 1.45], [-0.75, 1.34]],
      minimo: [[0, 1.2], [-0.3, 1.31], [-0.56, 1.24]],
    },
    ['indicador', 'minimo', 'polegar'],
  ),
  D: sinal(
    'De lado, estique o indicador e encoste os outros dedos na ponta do polegar.',
    DE_LADO, [[-0.44, 0.6], [-0.66, 0.84], [-0.76, 1.1]],
    {
      indicador: [[0.02, 1.5], [0.01, 1.81], [0.01, 2.05]],
      medio: [[-0.16, 1.42], [-0.5, 1.45], [-0.74, 1.22]],
      anelar: [[-0.12, 1.34], [-0.46, 1.38], [-0.7, 1.18]],
      minimo: [[-0.06, 1.2], [-0.36, 1.27], [-0.6, 1.12]],
    },
    ['indicador', 'medio', 'minimo', 'polegar'],
  ),
  E: sinal(
    'Dobre o polegar na frente da palma e desça as pontas dos dedos até ele.',
    DE_FRENTE, [[-0.46, 0.5], [-0.16, 0.62], [0.2, 0.63]],
    {
      indicador: [[-0.31, 1.34], [-0.3, 1.04], [-0.29, 0.83]],
      medio: [[-0.04, 1.4], [-0.03, 1.07], [-0.03, 0.84]],
      anelar: [[0.23, 1.34], [0.23, 1.04], [0.22, 0.82]],
      minimo: [[0.49, 1.18], [0.48, 0.94], [0.46, 0.76]],
    },
    POLEGAR_ATRAS,
  ),
  I: sinal(
    'Estique só o mindinho. O polegar segura os outros dedos.',
    DE_FRENTE, POLEGAR_POR_CIMA, { ...FECHADOS, minimo: ESTICADOS.minimo },
  ),
  L: sinal(
    'Estique o indicador para cima e abra o polegar para o lado.',
    DE_FRENTE, [[-0.6, 0.5], [-0.94, 0.6], [-1.24, 0.64]], { ...FECHADOS, indicador: ESTICADOS.indicador },
  ),
  // a mão pende para o lado do polegar, como nas fotos: em pé, o modelo confunde com o D
  O: sinal(
    'De lado, junte as pontas de todos os dedos na ponta do polegar.',
    [[0, 0], [-0.36, 0.24], [-0.22, 0.95], [-0.16, 0.98], [-0.09, 0.96], [-0.04, 0.9]],
    [[-0.68, 0.47], [-0.91, 0.73], [-0.99, 1.01]],
    {
      indicador: [[-0.44, 1.32], [-0.72, 1.38], [-0.95, 1.19]],
      medio: [[-0.4, 1.38], [-0.69, 1.42], [-0.92, 1.2]],
      anelar: [[-0.31, 1.37], [-0.6, 1.39], [-0.85, 1.18]],
      minimo: [[-0.2, 1.27], [-0.53, 1.33], [-0.8, 1.13]],
    },
    ['indicador', 'minimo', 'polegar'],
  ),
  R: sinal(
    'Estique o indicador e o médio e cruze um sobre o outro.',
    DE_FRENTE, POLEGAR_POR_CIMA,
    {
      ...FECHADOS,
      indicador: [[-0.13, 1.46], [0, 1.76], [0.1, 1.98]],
      medio: [[-0.1, 1.55], [-0.2, 1.89], [-0.28, 2.13]],
    },
    ['medio', 'minimo', 'anelar', 'indicador', 'polegar'],
  ),
  S: sinal(
    'Feche a mão e cruze o polegar na frente dos dedos.',
    DE_FRENTE, [[-0.58, 0.68], [-0.3, 1.04], [0.1, 1.08]], FECHADOS,
  ),
  U: sinal(
    'Estique o indicador e o médio, bem juntos.',
    DE_FRENTE, POLEGAR_POR_CIMA,
    {
      ...FECHADOS,
      indicador: [[-0.28, 1.46], [-0.24, 1.75], [-0.19, 1.97]],
      medio: [[-0.02, 1.52], [0.02, 1.83], [0.07, 2.07]],
    },
  ),
  V: sinal(
    'Estique o indicador e o médio, bem separados.',
    DE_FRENTE, POLEGAR_POR_CIMA,
    {
      ...FECHADOS,
      indicador: [[-0.46, 1.46], [-0.56, 1.76], [-0.64, 1.99]],
      medio: [[0.09, 1.56], [0.16, 1.9], [0.21, 2.15]],
    },
  ),
  W: sinal(
    'Estique três dedos, bem separados. O polegar segura o mindinho.',
    DE_FRENTE, [[-0.46, 0.5], [-0.12, 0.62], [0.24, 0.72]],
    {
      indicador: [[-0.5, 1.45], [-0.62, 1.74], [-0.71, 1.96]],
      medio: ESTICADOS.medio,
      anelar: [[0.4, 1.44], [0.51, 1.75], [0.59, 1.98]],
      minimo: [[0.53, 1.06], [0.49, 0.8], [0.38, 0.66]],
    },
  ),
} satisfies Record<string, Sinal>

export type LetraDesenhada = keyof typeof SINAIS
export const LETRAS_DESENHADAS = Object.keys(SINAIS) as LetraDesenhada[]

export const temDesenho = (letra: string): letra is LetraDesenhada => letra in SINAIS
