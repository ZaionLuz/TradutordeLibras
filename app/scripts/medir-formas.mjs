/**
 * Mede as regras de src/modelo/formas.ts nas mãos reais de dados/publico/.
 *
 * Essas mãos só fazem letras que o modelo já conhece, então o que dá para medir é quantas delas uma
 * regra tomaria por engano. O acerto das letras novas não sai daqui: não há mãos reais fazendo-as.
 *
 * Uso, em app/:  node scripts/medir-formas.mjs
 */
import { readdirSync, readFileSync } from 'node:fs'
import { lerForma } from '../src/modelo/formas.ts'
import { normalizar } from '../src/modelo/normalizar.ts'

const pasta = new URL('../../dados/publico/', import.meta.url)
const arquivos = readdirSync(pasta).filter((nome) => nome.endsWith('.json'))
if (!arquivos.length) throw new Error('Não há pontos em dados/publico/: veja docs/datasets.md')
const amostras = arquivos.flatMap((nome) => JSON.parse(readFileSync(new URL(nome, pasta), 'utf8')).amostras)

const tomadas = {}
for (const amostra of amostras) {
  const forma = lerForma(normalizar(amostra))
  tomadas[amostra.letra] ??= { mãos: 0, tomadas: 0, por: {} }
  const linha = tomadas[amostra.letra]
  linha.mãos++
  if (!forma) continue
  linha.tomadas++
  linha.por[forma] = (linha.por[forma] ?? 0) + 1
}

console.log('| Letra real | Mãos | Tomadas por uma regra | Por qual |\n|---|---|---|---|')
for (const [letra, { mãos, tomadas: n, por }] of Object.entries(tomadas).sort()) {
  const quais = Object.entries(por).map(([forma, vezes]) => `${forma}: ${vezes}`).join(', ')
  console.log(`| ${letra} | ${mãos} | ${n} (${((100 * n) / mãos).toFixed(1).replace('.', ',')}%) | ${quais} |`)
}
const total = Object.values(tomadas).reduce((soma, linha) => soma + linha.tomadas, 0)
console.log(`\nTotal: ${total} de ${amostras.length} (${((100 * total) / amostras.length).toFixed(2).replace('.', ',')}%)`)
