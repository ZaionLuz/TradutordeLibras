# app

Aplicativo web (Vite, React, TypeScript). Ele liga a webcam, mostra os 21 pontos da mão, ensina a fazer cada sinal e coleta amostras (veja [docs/coleta.md](../docs/coleta.md)). Quando existe um modelo treinado, mostra a letra ou o sinal reconhecido, monta o texto e fala.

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
| `npm run publicar` | Gera a versão final e envia para o site ([como funciona](../docs/decisoes.md#publicação)) |

## Modelo

`npm run dev` e `npm run build` copiam `letras.onnx` e `letras.json` de [`treino/saida/`](../treino/README.md) para `public/modelo/`, e também `sinais.onnx`, `sinais.json` e `exemplos.json`, se existirem. Sem esses três, o app só lê letras. Depois de treinar, reinicie o `npm run dev`. Sem modelo, o app avisa na tela e mostra só os pontos.

## Onde está cada coisa

| Arquivo | Função |
|---|---|
| `src/App.tsx` | Troca as telas e entrega cada quadro da câmera a quem usa |
| `src/Abertura.tsx`, `src/Sobre.tsx` | A primeira tela e as explicações do fim da página |
| `src/LimiteDeErro.tsx` | Avisa se uma tela quebrar, em vez de deixar a página vazia |
| `src/camera/Camera.tsx` | A imagem da câmera e o botão de ligar (mensagens de erro em `erros.ts`) |
| `src/maos/useDetectorDeMaos.ts` | Abre a câmera, baixa o detector e procura a mão em cada quadro |
| `src/maos/desenhar.ts` | Desenha os pontos e as linhas (quais pontos se ligam: `ligacoes.ts`) |
| `src/maos/quadro.ts` | Transforma o resultado do detector nos dados de um quadro |
| `src/coleta/Coleta.tsx` | Tela de coleta: consentimento, gravação e exportação |
| `src/coleta/gravacao.ts` | Regras da gravação e formato do arquivo |
| `src/coleta/contagem.ts` | Contagem regressiva que pode ser cancelada |
| `src/sinais/sinais.ts` | Os 27 sinais desenhados: os 21 pontos de cada um e como fazer |
| `src/sinais/desenho.ts` | Transforma os 21 pontos no contorno da mão (na tela: `Mao.tsx`) |
| `src/sinais/Guia.tsx` | Mostra como fazer cada letra |
| `src/sinais/Escrita.tsx` | O texto, com a mão de cada letra em cima |
| `src/reconhecimento/Reconhecimento.tsx` | Liga a câmera ao modelo e mostra a letra, a confiança e o texto |
| `src/reconhecimento/alfabeto.ts` | As 27 letras e quem lê cada uma: o modelo, uma regra ou o movimento |
| `src/texto/montagem.ts` | Monta palavras: quando a letra entra, espaço, apagar e limpar |
| `src/texto/BotaoCopiar.tsx` | Copia o texto |
| `src/voz/` | Fala o texto com uma voz local em pt-BR |
| `src/modelo/carregar.ts` | Baixa o modelo e o onnxruntime-web quando a câmera é ligada |
| `src/modelo/buscar.ts` | Lê os arquivos do modelo e separa "não existe" de "o servidor falhou" |
| `src/modelo/metadados.ts` | Confere se o `letras.json` serve para esta versão do app |
| `src/modelo/sessao.ts` | Abre um arquivo ONNX no onnxruntime-web (letras e sinais) |
| `src/modelo/normalizar.ts` | Prepara os pontos para o modelo (mesma conta de `treino/normalizar.py`) |
| `src/modelo/formas.ts` | Lê por regras de geometria as letras que o modelo não aprendeu |
| `src/movimento/movimento.ts` | Lê Ç, H, J, K e Z pelo caminho da mão ([como](../docs/decisoes.md#letras-com-movimento)) |
| `src/movimento/filme.ts` | Só para testes: uma câmera que filma os desenhos do guia |
| `src/modelo/reconhecedor.ts` | Passa os quadros às regras e ao modelo, uma conta por vez |
| `src/modelo/interpretar.ts` | Decide entre letra, "nenhum sinal" e "não reconhecido" |
| `src/vocabulario/Vocabulario.tsx` | A tela dos sinais: leitura, frase e lista |
| `src/vocabulario/GuiaDeSinais.tsx`, `Animacao.tsx` | A lista dos sinais e o exemplo animado de cada um |
| `src/vocabulario/momento.ts` | Separa a mão esquerda da direita em cada quadro |
| `src/vocabulario/separador.ts` | Diz onde cada sinal começa e termina |
| `src/vocabulario/trecho.ts` | Prepara o sinal para a rede (mesma conta de `treino/trecho_de_sinal.py`) |
| `src/vocabulario/leitor.ts` | Junta tudo e decide entre um sinal e "não reconhecido" |
| `src/vocabulario/carregar.ts`, `metadados.ts` | Baixam a rede dos sinais e conferem se ela serve |
| `src/extracao/` | Tira os pontos das fotos de um conjunto público ([passos](../docs/datasets.md)) |
| `csp.ts` | Regra que bloqueia conexões externas |
| `scripts/copiar-wasm.mjs` | Copia o WebAssembly do MediaPipe para `public/` |
| `scripts/copiar-modelo.mjs` | Copia o modelo treinado para `public/` |
| `scripts/medir-formas.mjs` | Conta quantas mãos reais as regras tomariam por engano |
| `scripts/medir-movimento.mjs` | Mede as letras com movimento, com movimentos simulados |
| `scripts/medir-sinais.mjs` | Passa as gravações do conjunto pelo código que lê os sinais |
| `scripts/publicar.mjs` | Envia `dist/` para o ramo `gh-pages` |
| `scripts/extrair-pontos.mjs` | Serve as fotos à página de extração e salva os pontos em `dados/publico/` |
| `public/404.html` | A página que o GitHub Pages mostra em um endereço que não existe |
| `public/manifest.webmanifest`, `icone-*.png` | Permitem instalar o site como aplicativo |
| `public/models/` | Modelo do detector de mãos (MediaPipe) |
