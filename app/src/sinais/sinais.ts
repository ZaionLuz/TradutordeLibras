import type { Letra } from '../reconhecimento/alfabeto.ts'

/**
 * Os sinais que o app ensina a fazer. Cada pose foi desenhada para este projeto, olhando como o
 * sinal é feito: não é uma amostra de ninguém.
 *
 * São os mesmos 21 pontos que o detector encontra. Unidade: a distância do pulso à base do dedo
 * médio. O pulso fica na origem e o y cresce para cima. É a mão direita como ela aparece no
 * espelho da câmera, com o polegar à esquerda. Toda pose é escrita com a mão em pé; `posicao`
 * diz como ela aparece no sinal.
 */
export type PontoDaPose = readonly [x: number, y: number]
export type Dedo = 'polegar' | 'indicador' | 'medio' | 'anelar' | 'minimo'

/** `pendurada`: dedos para baixo, vista pelo dorso. `deitada`: dedos para o lado, indicador em cima. */
export type Posicao = 'em-pe' | 'deitada' | 'pendurada'

export interface Sinal {
  comoFazer: string
  pontos: readonly PontoDaPose[]
  /** Do dedo mais longe ao mais perto de quem olha. Um dedo escondido atrás de outro fica de fora. */
  ordem: readonly Dedo[]
  posicao: Posicao
  /** O caminho do movimento, desenhado como seta (ou como tremor, sem a ponta). */
  movimento?: { tracos: readonly (readonly PontoDaPose[])[]; tremor?: boolean }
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
/** Os dedos fechados de quem vê o dorso: só aparece o nó de cada um. */
const FECHADOS_POR_TRAS: Dedos = {
  indicador: [[-0.3, 1.13], [-0.3, 1.1], [-0.3, 1.07]],
  medio: [[-0.03, 1.17], [-0.03, 1.14], [-0.03, 1.11]],
  anelar: [[0.24, 1.11], [0.24, 1.08], [0.24, 1.05]],
  minimo: [[0.5, 0.97], [0.5, 0.94], [0.5, 0.91]],
}
/** O polegar dobrado por cima dos dedos que estão fechados. */
const POLEGAR_POR_CIMA: Tres = [[-0.5, 0.58], [-0.24, 0.86], [0.1, 0.96]]
/** O polegar em pé, com a ponta entre o indicador e o médio. */
const POLEGAR_NO_MEIO: Tres = [[-0.5, 0.56], [-0.37, 0.9], [-0.13, 1.26]]
/** O polegar atrás da palma, para quem vê o dorso. */
const POLEGAR_ESCONDIDO: Tres = [[-0.36, 0.55], [-0.14, 0.8], [0.12, 0.88]]
/** O polegar em pé, encostado no lado do indicador esticado. */
const POLEGAR_AO_LADO: Tres = [[-0.53, 0.58], [-0.58, 0.94], [-0.5, 1.27]]

const POLEGAR_NA_FRENTE: readonly Dedo[] = ['minimo', 'anelar', 'medio', 'indicador', 'polegar']
const POLEGAR_ATRAS: readonly Dedo[] = ['polegar', 'minimo', 'anelar', 'medio', 'indicador']
const DE_COSTAS: readonly Dedo[] = ['minimo', 'anelar', 'medio', 'indicador']

function sinal(
  comoFazer: string,
  palma: Palma,
  polegar: Tres,
  dedos: Dedos,
  ordem = POLEGAR_NA_FRENTE,
  posicao: Posicao = 'em-pe',
): Sinal {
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
  return { comoFazer, pontos, ordem, posicao }
}

/** A mesma mão de outra letra, com um movimento. */
const mexendo = (base: Sinal, comoFazer: string, movimento: Sinal['movimento']): Sinal => ({
  ...base,
  comoFazer,
  movimento,
})

const C = sinal(
  'De lado, curve os dedos e o polegar, sem encostar as pontas.',
  DE_LADO, [[-0.42, 0.5], [-0.72, 0.57], [-1, 0.68]],
  {
    indicador: [[-0.14, 1.42], [-0.5, 1.55], [-0.84, 1.45]],
    medio: [[-0.1, 1.44], [-0.48, 1.54], [-0.82, 1.42]],
    anelar: [[-0.06, 1.36], [-0.44, 1.45], [-0.75, 1.34]],
    minimo: [[0, 1.2], [-0.3, 1.31], [-0.56, 1.24]],
  },
  ['indicador', 'minimo', 'polegar'],
)

const I = sinal(
  'Estique só o mindinho. O polegar segura os outros dedos.',
  DE_FRENTE, POLEGAR_POR_CIMA, { ...FECHADOS, minimo: ESTICADOS.minimo },
)

/** A mão de H e de K: só o movimento muda. */
const H_OU_K = sinal(
  '',
  DE_FRENTE, POLEGAR_NO_MEIO,
  {
    ...FECHADOS,
    indicador: [[-0.37, 1.48], [-0.42, 1.79], [-0.46, 2.03]],
    medio: [[0.07, 1.56], [0.14, 1.9], [0.19, 2.15]],
  },
)

export const SINAIS = {
  A: sinal(
    'Feche a mão e encoste o polegar no lado do indicador.',
    DE_FRENTE, [[-0.54, 0.6], [-0.62, 0.95], [-0.6, 1.27]], FECHADOS, POLEGAR_ATRAS,
  ),
  B: sinal(
    'Quatro dedos esticados e juntos. O polegar dobra na frente da palma.',
    DE_FRENTE, [[-0.48, 0.54], [-0.18, 0.68], [0.13, 0.7]], ESTICADOS,
  ),
  C,
  Ç: mexendo(C, 'Faça o C e balance a mão, como um tremor.', {
    tracos: [
      [[0.46, 1.52], [0.57, 1.24], [0.54, 0.95]],
      [[0.66, 1.62], [0.8, 1.24], [0.76, 0.85]],
      [[-1.2, 1.2], [-1.28, 1.02], [-1.24, 0.82]],
      [[-1.38, 1.3], [-1.49, 1.02], [-1.43, 0.72]],
    ],
    tremor: true,
  }),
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
  F: sinal(
    'Estique três dedos. Dobre o indicador e ponha o polegar na frente dele.',
    DE_FRENTE, [[-0.5, 0.56], [-0.47, 0.92], [-0.32, 1.24]],
    { ...ESTICADOS, indicador: [[-0.46, 1.3], [-0.16, 1.24], [0.09, 1.1]] },
  ),
  G: sinal(
    'Estique o indicador e encoste o polegar em pé ao lado dele.',
    DE_FRENTE, POLEGAR_AO_LADO, { ...FECHADOS, indicador: ESTICADOS.indicador },
  ),
  H: mexendo(H_OU_K, 'Estique o indicador e o médio, com o polegar entre eles. Gire o punho.', {
    tracos: [[[-0.62, 0.14], [-0.5, -0.12], [0, -0.22], [0.5, -0.12], [0.62, 0.16]]],
  }),
  I,
  J: mexendo(I, 'Faça o I e desenhe um J no ar com o mindinho.', {
    tracos: [[[0.86, 1.75], [0.88, 0.62], [0.86, 0.14], [0.5, 0.12], [0.4, 0.38]]],
  }),
  K: mexendo(H_OU_K, 'Estique o indicador e o médio, com o polegar entre eles. Suba a mão.', {
    tracos: [[[0.68, 1.45], [0.68, 2.2]]],
  }),
  L: sinal(
    'Estique o indicador para cima e abra o polegar para o lado.',
    DE_FRENTE, [[-0.6, 0.5], [-0.94, 0.6], [-1.24, 0.64]], { ...FECHADOS, indicador: ESTICADOS.indicador },
  ),
  M: sinal(
    'Vire a mão para baixo, com o dorso para a câmera, e estique três dedos.',
    DE_FRENTE, POLEGAR_ESCONDIDO, { ...ESTICADOS, minimo: FECHADOS_POR_TRAS.minimo }, DE_COSTAS, 'pendurada',
  ),
  N: sinal(
    'Vire a mão para baixo, com o dorso para a câmera, e estique dois dedos.',
    DE_FRENTE, POLEGAR_ESCONDIDO,
    { ...FECHADOS_POR_TRAS, indicador: ESTICADOS.indicador, medio: ESTICADOS.medio }, DE_COSTAS, 'pendurada',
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
  P: sinal(
    'Deite a mão de lado. Estique o indicador e o médio, com o polegar entre eles.',
    DE_FRENTE, POLEGAR_NO_MEIO,
    { ...FECHADOS, indicador: ESTICADOS.indicador, medio: [[0.13, 1.51], [0.29, 1.81], [0.41, 2.03]] },
    POLEGAR_NA_FRENTE, 'deitada',
  ),
  Q: sinal(
    'Vire a mão para baixo, com o dorso para a câmera, e estique só o indicador.',
    DE_FRENTE, POLEGAR_AO_LADO, { ...FECHADOS_POR_TRAS, indicador: ESTICADOS.indicador }, POLEGAR_ATRAS, 'pendurada',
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
  T: sinal(
    'Estique três dedos. Dobre o indicador na frente do polegar, que aparece ao lado do médio.',
    DE_FRENTE, [[-0.5, 0.56], [-0.34, 0.94], [-0.12, 1.3]],
    { ...ESTICADOS, indicador: [[-0.4, 1.42], [-0.4, 1.16], [-0.39, 0.96]] },
    ['minimo', 'anelar', 'medio', 'polegar', 'indicador'],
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
  X: {
    ...sinal(
      'Deite a mão de lado e dobre o indicador como um gancho. Puxe a mão para trás.',
      DE_FRENTE, POLEGAR_POR_CIMA, { ...FECHADOS, indicador: [[-0.36, 1.44], [-0.18, 1.66], [0.03, 1.5]] },
      POLEGAR_NA_FRENTE, 'deitada',
    ),
    movimento: { tracos: [[[1.5, 0.06], [0.6, 0.06]]] },
  },
  Y: sinal(
    'Estique o polegar e o mindinho. Os outros dedos ficam fechados.',
    DE_FRENTE, [[-0.6, 0.54], [-0.93, 0.74], [-1.2, 0.95]],
    { ...FECHADOS, minimo: [[0.6, 1.19], [0.71, 1.43], [0.79, 1.62]] },
  ),
  Z: mexendo(
    sinal('', DE_FRENTE, POLEGAR_POR_CIMA, { ...FECHADOS, indicador: ESTICADOS.indicador }),
    'Estique só o indicador e desenhe um Z no ar.',
    { tracos: [[[0.06, 2.14], [0.74, 2.14], [0.08, 1.62], [0.78, 1.62]]] },
  ),
} satisfies Record<Letra, Sinal>

