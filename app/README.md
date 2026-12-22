# app

Aplicativo web (Vite, React, TypeScript). Ele liga a webcam, mostra os 21 pontos da mão e coleta amostras (veja [docs/coleta.md](../docs/coleta.md)). Quando existe um modelo treinado, mostra a letra reconhecida, monta palavras e fala o texto.

## Como rodar

Precisa do Node 22.12 ou mais novo. Nesta pasta:

```
npm install
npm run dev
```

Abra o endereço mostrado (normalmente <http://localhost:5173>) e clique em **Ligar câmera**.

| Comando | O que faz |
|---|---|
| `npm test` | Roda os testes |
| `npm run build` | Confere os tipos e gera a versão final |
| `npm run preview` | Serve a versão final, com o bloqueio de rede completo |
| `npm run lint` | Procura problemas no código |

## Modelo

`npm run dev` e `npm run build` copiam `letras.onnx` e `letras.json` de [`treino/saida/`](../treino/README.md) para `public/modelo/`. Depois de treinar, reinicie o `npm run dev`. Sem modelo, o app avisa na tela e mostra só os pontos.

## Onde está cada coisa

| Arquivo | Função |
|---|---|
| `src/maos/useDetectorDeMaos.ts` | Abre a câmera e procura a mão em cada quadro |
| `src/maos/desenhar.ts` | Desenha os pontos e as linhas |
| `src/maos/quadro.ts` | Transforma o resultado do detector nos dados de um quadro |
| `src/coleta/Coleta.tsx` | Tela de coleta: consentimento, gravação e exportação |
| `src/coleta/gravacao.ts` | Regras da gravação e formato do arquivo |
| `src/coleta/contagem.ts` | Contagem regressiva que pode ser cancelada |
| `src/reconhecimento/Reconhecimento.tsx` | Tela de reconhecimento |
| `src/reconhecimento/Alfabeto.tsx` | Quadro com as 27 letras (regras em `alfabeto.ts`) |
| `src/texto/montagem.ts` | Monta palavras: quando a letra entra, espaço, apagar e limpar |
| `src/voz/` | Fala o texto com uma voz local em pt-BR |
| `src/modelo/carregar.ts` | Carrega o modelo com o onnxruntime-web |
| `src/modelo/metadados.ts` | Confere se o `letras.json` serve para esta versão do app |
| `src/modelo/normalizar.ts` | Prepara os pontos para o modelo (mesma conta de `treino/normalizar.py`) |
| `src/modelo/reconhecedor.ts` | Passa os quadros ao modelo, uma conta por vez |
| `src/modelo/interpretar.ts` | Decide entre letra, "nenhum sinal" e "não reconhecido" |
| `src/camera/erros.ts` | Mensagens de erro da câmera |
| `src/extracao/` | Tira os pontos das fotos de um conjunto público ([passos](../docs/datasets.md)) |
| `csp.ts` | Regra que bloqueia conexões externas |
| `scripts/copiar-wasm.mjs` | Copia o WebAssembly do MediaPipe para `public/` |
| `scripts/copiar-modelo.mjs` | Copia o modelo treinado para `public/` |
| `scripts/extrair-pontos.mjs` | Serve as fotos à página de extração e salva os pontos em `dados/publico/` |
| `public/models/` | Modelo do detector de mãos (MediaPipe) |
