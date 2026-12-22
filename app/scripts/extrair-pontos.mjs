// Tira os pontos da mão das fotos de um conjunto público, com uma subpasta por letra.
// Uso, dentro de app/:  node scripts/extrair-pontos.mjs <pasta das letras>
// Abra o endereço mostrado: o navegador processa as fotos e só os pontos vão para dados/publico/.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import './copiar-wasm.mjs'

const app = fileURLToPath(new URL('..', import.meta.url))
const destino = resolve(app, '..', 'dados', 'publico')
const PORTA = 5174
const ENDERECO = `http://localhost:${PORTA}`
const PAGINA = `<!doctype html>
<html lang="pt-BR">
  <head><meta charset="UTF-8" /><title>Extrair pontos das fotos</title></head>
  <body>
    <h1>Extrair pontos das fotos</h1>
    <p id="andamento">Preparando…</p>
    <script type="module" src="/src/extracao/extrair.ts"></script>
  </body>
</html>`

if (!process.argv[2]) {
  console.error('Diga a pasta que tem uma subpasta por letra.')
  process.exit(1)
}
const pasta = resolve(process.argv[2])
const fotos = Object.fromEntries(
  readdirSync(pasta, { withFileTypes: true })
    .filter((entrada) => entrada.isDirectory() && /^[A-Z]$/.test(entrada.name))
    .map(({ name }) => [name, readdirSync(join(pasta, name)).filter((n) => /\.jpe?g$/i.test(n))]),
)
if (!Object.keys(fotos).length) {
  console.error(`Nenhuma subpasta de letra em ${pasta}`)
  process.exit(1)
}

async function corpo(pedido) {
  const partes = []
  for await (const parte of pedido) partes.push(parte)
  return Buffer.concat(partes).toString('utf8')
}

function salvar({ arquivo, resumo }) {
  mkdirSync(destino, { recursive: true })
  // nome fixo: uma nova extração substitui a anterior, em vez de o treino ver as duas
  const saida = join(destino, 'amostras_conjunto.json')
  writeFileSync(saida, JSON.stringify(arquivo))
  console.table(resumo)
  console.log(`${arquivo.amostras.length} mãos salvas em ${saida}`)
  return saida
}

const rotas = {
  name: 'fotos-do-conjunto',
  configureServer(servidor) {
    servidor.middlewares.use(async (pedido, resposta, proximo) => {
      const { pathname } = new URL(pedido.url, ENDERECO)

      if (pathname === '/extrair') {
        resposta.setHeader('content-type', 'text/html; charset=utf-8')
        return resposta.end(await servidor.transformIndexHtml(pathname, PAGINA))
      }
      if (pathname === '/conjunto/lista') return resposta.end(JSON.stringify(fotos))
      if (pathname.startsWith('/conjunto/foto/')) {
        const [letra, nome] = pathname.split('/').slice(3).map(decodeURIComponent)
        // só o que está na lista: nada de caminhos montados pelo pedido
        if (!fotos[letra]?.includes(nome)) {
          resposta.statusCode = 404
          return resposta.end()
        }
        resposta.setHeader('content-type', 'image/jpeg')
        return resposta.end(readFileSync(join(pasta, letra, nome)))
      }
      // gravar só a pedido da própria página
      if (pedido.method === 'POST' && pedido.headers.origin === ENDERECO) {
        if (pathname === '/conjunto/pontos') {
          const saida = salvar(JSON.parse(await corpo(pedido)))
          resposta.end(`Pronto: os pontos foram salvos em ${saida}. Pode fechar esta página.`)
          return setTimeout(() => servidor.close(), 500)
        }
        if (pathname === '/conjunto/erro') {
          console.error(`A página falhou: ${await corpo(pedido)}`)
          process.exitCode = 1
          resposta.end()
          return setTimeout(() => servidor.close(), 500)
        }
      }
      proximo()
    })
  },
}

const servidor = await createServer({
  root: app,
  server: { port: PORTA, strictPort: true },
  plugins: [rotas],
})
await servidor.listen()
console.log(`Abra ${ENDERECO}/extrair`)
