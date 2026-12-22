// Leva o modelo treinado (treino/saida/) para o app. Sem modelo, o app avisa na tela.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const caminho = (relativo) => fileURLToPath(new URL(relativo, import.meta.url))
const origem = caminho('../../treino/saida')
const destino = caminho('../public/modelo')
const arquivos = ['letras.onnx', 'letras.json']

// apaga antes: o app não pode ficar com um modelo que o treino já não tem
rmSync(destino, { recursive: true, force: true })
if (arquivos.every((nome) => existsSync(join(origem, nome)))) {
  mkdirSync(destino, { recursive: true })
  for (const nome of arquivos) cpSync(join(origem, nome), join(destino, nome))
}
