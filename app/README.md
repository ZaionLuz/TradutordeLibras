# app

Aplicativo web (Vite, React, TypeScript). Hoje ele liga a webcam, mostra os 21 pontos da mão e coleta amostras (veja [docs/coleta.md](../docs/coleta.md)).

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

## Onde está cada coisa

| Arquivo | Função |
|---|---|
| `src/maos/useDetectorDeMaos.ts` | Abre a câmera e procura a mão em cada quadro |
| `src/maos/desenhar.ts` | Desenha os pontos e as linhas |
| `src/maos/quadro.ts` | Transforma o resultado do detector nos dados de um quadro |
| `src/coleta/Coleta.tsx` | Tela de coleta: consentimento, gravação e exportação |
| `src/coleta/gravacao.ts` | Regras da gravação e formato do arquivo |
| `src/coleta/contagem.ts` | Contagem regressiva que pode ser cancelada |
| `src/modelo/normalizar.ts` | Prepara os pontos para o modelo (mesma conta de `treino/normalizar.py`) |
| `src/camera/erros.ts` | Mensagens de erro da câmera |
| `csp.ts` | Regra que bloqueia conexões externas |
| `scripts/copiar-wasm.mjs` | Copia o WebAssembly do MediaPipe para `public/` |
| `public/models/` | Modelo do detector de mãos |
