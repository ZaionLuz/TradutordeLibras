import { describe, expect, it } from 'vitest'
import { ALFABETO, type Letra } from '../reconhecimento/alfabeto.ts'
import { SINAIS } from '../sinais/sinais.ts'
import { filmar, seguir, type Camera, type Cena } from './filme.ts'

const seta = (letra: 'J' | 'K' | 'Z') => seguir(SINAIS[letra].movimento!.tracos[0])
const tremer = (vezes: number, largura = 0.15) => (t: number) =>
  [largura * Math.sin(2 * Math.PI * vezes * t), 0] as const
const parada = (letra: Letra, ms = 400): Cena => ({ letra, ms })

/** O movimento do guia, que começa e termina com a mão parada. */
const MOVIMENTOS: Record<'Ç' | 'H' | 'J' | 'K' | 'Z', (ms: number) => Cena> = {
  Ç: (ms) => ({ letra: 'Ç', ms, andar: tremer(4) }),
  H: (ms) => ({ letra: 'H', ms, girar: (t) => 180 * t }),
  J: (ms) => ({ letra: 'J', ms, andar: seta('J') }),
  K: (ms) => ({ letra: 'K', ms, andar: seta('K') }),
  Z: (ms) => ({ letra: 'Z', ms, andar: seta('Z') }),
}
const LETRAS = Object.keys(MOVIMENTOS) as (keyof typeof MOVIMENTOS)[]
const fazer = (letra: keyof typeof MOVIMENTOS, ms = 900, camera?: Camera) => {
  const cena = MOVIMENTOS[letra](ms)
  // depois do H a mão continua virada
  const fim = { ...parada(letra, 300), girar: () => cena.girar?.(1) ?? 0 }
  return filmar([parada(letra), cena, fim], camera)
}

describe('os movimentos do guia', () => {
  it.each(LETRAS)('%s é lido quando a mão segue a seta', (letra) => {
    expect(fazer(letra).letras).toBe(letra)
  })

  it.each(LETRAS)('%s é lido com a mão esquerda', (letra) => {
    expect(fazer(letra, 900, { esquerda: true }).letras).toBe(letra)
  })

  it.each(LETRAS)('%s é lido depressa e devagar', (letra) => {
    expect(fazer(letra, 600).letras).toBe(letra)
    expect(fazer(letra, letra === 'Ç' ? 1300 : 2000).letras).toBe(letra)
  })

  it.each(LETRAS)('%s é lido numa câmera lenta e com os pontos tremendo', (letra) => {
    expect(fazer(letra, 1000, { fps: 15, ruido: 0.03 }).letras).toBe(letra)
  })

  it.each(LETRAS)('%s é lido de perto e de longe', (letra) => {
    expect(fazer(letra, 900, { tamanho: 45 }).letras).toBe(letra)
    expect(fazer(letra, 900, { tamanho: 160 }).letras).toBe(letra)
  })

  it.each(['J', 'Z'] as const)('%s também vale espelhado', (letra) => {
    const cena = MOVIMENTOS[letra](900)
    const espelhada: Cena = { ...cena, andar: (t) => [-cena.andar!(t)[0], cena.andar!(t)[1]] }
    expect(filmar([parada(letra), espelhada, parada(letra)]).letras).toBe(letra)
  })

  it('Z é lido mesmo que a ponta do dedo suma no borrão', () => {
    const cena = { ...MOVIMENTOS.Z(1000), borrada: true }
    expect(filmar([parada('Z'), cena, parada('Z')]).letras).toBe('Z')
  })

  it.each([
    ['com os traços caindo', [[0, 0], [0.7, -0.5], [0.05, -0.8], [0.75, -1.3]]],
    ['com o traço do meio quase deitado', [[0, 0], [1.5, -0.6], [0.1, -0.75], [1.5, -1.2]]],
  ] as const)('aceita um Z torto, %s', (_, traco) => {
    const cena: Cena = { letra: 'Z', ms: 1000, andar: seguir(traco) }
    expect(filmar([parada('Z'), cena, parada('Z')]).letras).toBe('Z')
  })

  it('Ç é lido mesmo que o modelo hesite por um ou dois quadros', () => {
    const lida = (i: number) => (i % 10 === 4 ? null : i % 10 === 5 ? 'D' : 'C')
    expect(filmar([parada('C'), { ...MOVIMENTOS.Ç(1300), lida }]).letras).toBe('Ç')
  })

  it('um C parado não vira Ç quando só os dedos escondidos pulam', () => {
    expect(filmar([{ ...parada('C', 4000), escondidos: true }]).letras).toBe('')
  })

  it('J é lido quando só o modelo reconhece o I', () => {
    // os pontos mostram outros dedos esticados: o detector erra nos dedos dobrados
    const outraMao: Pick<Cena, 'letra' | 'lida'> = { letra: 'U', lida: () => 'I' }
    const cenas = [parada('J'), MOVIMENTOS.J(900), parada('J')].map((cena) => ({ ...cena, ...outraMao }))
    expect(filmar(cenas).letras).toBe('J')
  })

  it('aceita uma pausa em cada canto do Z', () => {
    const [a, b, c, d] = SINAIS.Z.movimento!.tracos[0]
    const traco = (de: typeof a, ate: typeof a): Cena => ({ letra: 'Z', ms: 350, andar: seguir([de, ate]) })
    const pausa = parada('Z', 250)
    expect(filmar([parada('Z'), traco(a, b), pausa, traco(b, c), pausa, traco(c, d), pausa]).letras).toBe('Z')
  })

  it.each(['J', 'Z'] as const)('%s é lido mesmo que a mão pare só um instante antes', (letra) => {
    // o detector leva até 0,3 s para achar a mão que chega: sobra pouco tempo dela parada
    expect(filmar([parada(letra, 200), MOVIMENTOS[letra](900), parada(letra)]).letras).toBe(letra)
  })

  it('diz desde quando a mão de partida estava ali', () => {
    const [lido] = filmar([parada('A', 1000), parada('J', 700), MOVIMENTOS.J(900), parada('J')]).lidos
    expect(lido.desde).toBeGreaterThan(1000)
    expect(lido.desde).toBeLessThan(1100)
  })
})

describe('a letra que a mão de partida mostrava', () => {
  const substitui = (...cenas: Cena[]) => filmar(cenas).lidos.map((lido) => lido.substitui.join(''))

  it('é a que o movimento substitui, se já foi escrita', () => {
    expect(substitui(parada('C'), MOVIMENTOS.Ç(900))).toEqual(['C'])
    expect(substitui(parada('J'), MOVIMENTOS.J(900), parada('J'))).toEqual(['I'])
    expect(substitui(parada('K'), MOVIMENTOS.K(900), parada('K'))).toEqual([''])
    expect(substitui(parada('Z'), MOVIMENTOS.Z(900), parada('Z'))).toEqual(['DG'])
  })

  it('é o L só quando o Z foi feito com a mão do L', () => {
    const zDoL: Cena = { ...MOVIMENTOS.Z(900), letra: 'L' }
    expect(substitui(parada('L'), zDoL, parada('L'))).toEqual(['L'])
    expect(substitui(parada('L', 1200), parada('Z'), MOVIMENTOS.Z(900), parada('Z'))).toEqual(['DG'])
  })
})

describe('o que não é movimento', () => {
  it.each(ALFABETO)('%s parado, com os pontos tremendo, não vira outra letra', (letra) => {
    expect(filmar([parada(letra, 4000)], { ruido: 0.03 }).letras).toBe('')
  })

  const abaixar: [string, Cena[]][] = [
    ['reto até sair da imagem', [{ letra: 'I', ms: 600, andar: (t) => [0, -3 * t] }, { letra: 'I', ms: 500, semMao: true }]],
    ['reto e parar embaixo', [{ letra: 'I', ms: 600, andar: (t) => [0, -1.5 * t] }, parada('I')]],
    ['na diagonal e parar', [{ letra: 'I', ms: 600, andar: (t) => [0.8 * t, -1.6 * t] }, parada('I')]],
    ['em arco, como quem deita o braço', [
      { letra: 'I', ms: 700, andar: (t) => [2 * Math.sin((t * Math.PI) / 2), 2 * Math.cos((t * Math.PI) / 2) - 2] },
      parada('I'),
    ]],
    ['fechando a mão', [{ letra: 'S', ms: 600, andar: (t) => [0.5 * t, -1.5 * t] }, parada('S')]],
  ]
  it.each(abaixar)('fazer o I e abaixar a mão %s não é J', (_, cenas) => {
    expect(filmar([parada('I', 1100), ...cenas]).letras).toBe('')
  })

  it('passar do I para outra letra, em outro lugar, não é J', () => {
    const mudar: Cena = { letra: 'A', ms: 300, andar: (t) => [0.6 * t, -0.8 * t] }
    expect(filmar([parada('I', 1100), mudar, parada('A', 1100)]).letras).toBe('')
  })

  it('erguer um V não é K, nem erguer pouco a mão do K', () => {
    expect(filmar([parada('V'), { letra: 'V', ms: 600, andar: seta('K') }, parada('V')]).letras).toBe('')
    expect(filmar([parada('K'), { letra: 'K', ms: 600, andar: (t) => [0, 0.3 * t] }, parada('K')]).letras).toBe('')
  })

  it('balançar o indicador, sem descer, não é Z', () => {
    const cena: Cena = { letra: 'Z', ms: 1200, andar: tremer(3, 0.5) }
    expect(filmar([parada('Z'), cena, parada('Z')]).letras).toBe('')
  })

  it('abaixar a mão em zigue-zague não é Z', () => {
    const cena: Cena = { letra: 'Z', ms: 1000, andar: seguir([[0, 0], [0.4, -0.6], [0, -1.2], [0.4, -1.8]]) }
    expect(filmar([parada('Z'), cena, parada('Z')]).letras).toBe('')
  })

  it('mexer o C uma vez só não é Ç', () => {
    expect(filmar([parada('C'), { letra: 'C', ms: 600, andar: tremer(1, 0.3) }, parada('C')]).letras).toBe('')
  })

  it.each(['J', 'Z'] as const)('%s não vale sem parar a mão antes', (letra) => {
    const chegando: Cena = { letra, ms: 200, andar: (t) => [0, 1.2 * t] }
    expect(filmar([chegando, MOVIMENTOS[letra](900), parada(letra)]).letras).toBe('')
  })

  it('não completa se a mão some no meio', () => {
    const [ida, volta] = [seguir([[0, 0], [0, -1.6]]), seguir([[0, 0], [-0.6, 0]])]
    const cenas: Cena[] = [
      parada('J'),
      { letra: 'J', ms: 500, andar: ida },
      { letra: 'J', ms: 500, semMao: true },
      { letra: 'J', ms: 300, andar: volta },
      parada('J'),
    ]
    expect(filmar(cenas).letras).toBe('')
  })

  it('aguenta a mão sumir por poucos quadros', () => {
    const cenas: Cena[] = [
      parada('J'),
      { letra: 'J', ms: 500, andar: seguir([[0, 0], [0, -1.6]]) },
      { letra: 'J', ms: 100, semMao: true },
      { letra: 'J', ms: 300, andar: seguir([[0, 0], [-0.6, 0]]) },
      parada('J'),
    ]
    expect(filmar(cenas).letras).toBe('J')
  })
})

describe('segurar a leitura das letras paradas', () => {
  it('parada, não segura nada', () => {
    const { leitor } = filmar([parada('I', 1000)])
    expect(leitor.segura('I')).toBe(false)
    expect(leitor.segura(null)).toBe(false)
  })

  it('no meio do movimento, segura a letra de partida e a dúvida, mas não outra letra', () => {
    const { leitor } = filmar([parada('I'), { letra: 'I', ms: 300, andar: (t) => [0, -t] }])
    expect(leitor.segura('I')).toBe(true)
    expect(leitor.segura(null)).toBe(true)
    expect(leitor.segura('A')).toBe(false)
  })

  it('depois do movimento, segura tudo até a mão mudar', () => {
    const feito = [parada('J'), MOVIMENTOS.J(900), parada('J', 3000)]
    expect(filmar(feito).leitor.segura('I')).toBe(true)
    expect(filmar([...feito, parada('A', 200)]).leitor.segura('A')).toBe(true)
    expect(filmar([...feito, parada('A', 500)]).leitor.segura('A')).toBe(false)
    expect(filmar([...feito, { letra: 'A', ms: 500, semMao: true }]).leitor.segura(null)).toBe(false)
  })

  it('a mesma mão parada não repete o movimento', () => {
    expect(filmar([parada('J'), MOVIMENTOS.J(900), parada('J', 3000)]).letras).toBe('J')
  })

  it('o movimento pode ser repetido depois de desfazer o sinal', () => {
    const vez = [parada('J'), MOVIMENTOS.J(900), parada('J'), { letra: 'J', ms: 800, semMao: true } as Cena]
    expect(filmar([...vez, ...vez]).letras).toBe('JJ')
  })
})
