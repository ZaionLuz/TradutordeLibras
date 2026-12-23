import { describe, expect, it } from 'vitest'
import type { Letra, LetraComMovimento } from '../reconhecimento/alfabeto.ts'
import { montar, MONTAGEM_VAZIA, progresso, type Acao } from './montagem.ts'

/** Uma leitura a cada 50 ms, como se fosse a câmera. */
function simular() {
  let montagem = MONTAGEM_VAZIA
  let agora = 0
  const filme = {
    ver(letra: Letra | null, ms: number) {
      for (let passou = 0; passou < ms; passou += 50) {
        agora += 50
        montagem = montar(montagem, { tipo: 'leitura', letra, agora })
      }
      return filme
    },
    /** Um movimento que começou com a mão que apareceu há `ms` e que, parada, mostrava `partida`. */
    mover(letra: LetraComMovimento, ms: number, partida: Letra[]) {
      montagem = montar(montagem, { tipo: 'movimento', letra, desde: agora - ms, substitui: partida })
      return filme
    },
    fazer(tipo: Exclude<Acao['tipo'], 'leitura' | 'movimento'>) {
      montagem = montar(montagem, { tipo })
      return filme
    },
    get texto() {
      return montagem.texto
    },
    progresso(letra: Letra) {
      return progresso(montagem, letra)
    },
  }
  return filme
}

describe('montar palavras', () => {
  it('a letra entra quando completa 1 segundo parada', () => {
    const filme = simular().ver('A', 1000) // a primeira leitura só começa a contagem
    expect(filme.texto).toBe('')
    expect(filme.ver('A', 50).texto).toBe('A')
  })

  it('segurar a letra não repete', () => {
    expect(simular().ver('A', 5000).texto).toBe('A')
  })

  it('uma oscilação curta não zera a contagem', () => {
    expect(simular().ver('A', 600).ver(null, 200).ver('A', 500).texto).toBe('A')
    expect(simular().ver('A', 600).ver('B', 100).ver('A', 500).texto).toBe('A')
  })

  it('tirar a mão antes da hora zera a contagem', () => {
    expect(simular().ver('A', 900).ver(null, 400).ver('A', 900).texto).toBe('')
  })

  it('repete a letra depois de o sinal ser desfeito', () => {
    expect(simular().ver('R', 1100).ver(null, 400).ver('R', 1100).texto).toBe('RR')
  })

  it('passa de uma letra para outra', () => {
    expect(simular().ver('A', 1100).ver('B', 1400).texto).toBe('AB')
  })

  it('sem letra, nada entra', () => {
    expect(simular().ver(null, 3000).texto).toBe('')
  })

  it('uma página travada não faz a letra entrar', () => {
    let montagem = montar(MONTAGEM_VAZIA, { tipo: 'leitura', letra: 'A', agora: 0 })
    montagem = montar(montagem, { tipo: 'leitura', letra: 'A', agora: 60_000 })
    expect(montagem.texto).toBe('')
  })

  it('interromper a câmera mantém o texto e recomeça a contagem', () => {
    const filme = simular().ver('A', 1100).ver('B', 900).fazer('interromper').ver('B', 900)
    expect(filme.texto).toBe('A')
    expect(filme.ver('B', 200).texto).toBe('AB')
  })

  it('tem espaço, apagar e limpar', () => {
    const filme = simular().ver('A', 1100).fazer('espaco').ver(null, 400).ver('B', 1100)
    expect(filme.texto).toBe('A B')
    expect(filme.fazer('apagar').texto).toBe('A ')
    expect(filme.fazer('limpar').texto).toBe('')
  })

  it('não começa com espaço nem repete o espaço', () => {
    const filme = simular().fazer('espaco')
    expect(filme.texto).toBe('')
    expect(filme.ver('A', 1100).fazer('espaco').fazer('espaco').texto).toBe('A ')
  })

  it('apagar com a letra ainda na mão não a escreve de novo', () => {
    expect(simular().ver('A', 1100).fazer('apagar').ver('A', 2000).texto).toBe('')
  })

  it('o movimento escreve a letra na hora', () => {
    expect(simular().ver('A', 1100).ver('I', 400).mover('J', 400, ['I']).texto).toBe('AJ')
  })

  it('a letra de partida, escrita na mesma pose, vira a letra do movimento', () => {
    expect(simular().ver('A', 1100).ver('C', 1500).mover('Ç', 1500, ['C']).texto).toBe('AÇ')
  })

  it('a letra de outra mão continua, mesmo sem soltar entre as duas', () => {
    expect(simular().ver('L', 1100).ver('G', 400).mover('Z', 1500, ['D', 'G']).texto).toBe('LZ')
  })

  it('a mesma letra escrita antes, em outra pose, continua no texto', () => {
    const filme = simular().ver('T', 1100).ver('I', 1400).ver(null, 400).ver('I', 400)
    expect(filme.mover('J', 400, ['I']).texto).toBe('TIJ')
  })

  it('o movimento não apaga nada quando a letra de partida já saiu do fim do texto', () => {
    expect(simular().ver('C', 1500).fazer('apagar').mover('Ç', 1500, ['C']).texto).toBe('Ç')
    expect(simular().ver('C', 1500).fazer('espaco').mover('Ç', 1500, ['C']).texto).toBe('C Ç')
    expect(simular().ver('C', 1500).fazer('limpar').mover('Ç', 1500, ['C']).texto).toBe('Ç')
  })

  it('dois movimentos seguidos não se apagam', () => {
    expect(simular().ver('I', 500).mover('J', 500, ['I']).mover('J', 500, ['I']).texto).toBe('JJ')
  })

  it('informa quanto falta para a letra entrar', () => {
    const filme = simular()
    expect(filme.progresso('A')).toBe(0)
    expect(filme.ver('A', 550).progresso('A')).toBe(0.5)
    expect(filme.ver('A', 800).progresso('A')).toBe(1)
    expect(filme.ver(null, 400).progresso('A')).toBe(0)
  })

  // indo direto de um sinal para outro, a candidata ainda é a anterior por 0,3 s
  it('não diz que escreveu a letra nova enquanto ainda conta a anterior', () => {
    expect(simular().ver('A', 1100).ver('B', 100).progresso('B')).toBe(0)
  })
})
