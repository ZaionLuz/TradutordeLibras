# treino

Treina o modelo que reconhece as letras a partir dos pontos da mão (Python e PyTorch). Como ele é avaliado está em [docs/decisoes.md](../docs/decisoes.md).

## Preparar (uma vez)

Os comandos abaixo rodam dentro desta pasta. Use o Python 3.14: o `onnxruntime` 1.32.0 ainda não tem pacote para o 3.15.

```powershell
py -3.14 -m venv .venv
```

```powershell
.venv\Scripts\python -m pip install -r requirements.txt
```

## Treinar

Com os arquivos exportados pela tela de coleta em `dados/amostras/`:

```powershell
.venv\Scripts\python treinar.py
```

Para um modelo provisório com fotos de um conjunto público, veja os passos em [docs/datasets.md](../docs/datasets.md).

Saem três arquivos em `treino/saida/`, que o git ignora:

| Arquivo | Conteúdo |
|---|---|
| `relatorio.md` | Acurácia por letra, matriz de confusão e confiança |
| `letras.onnx` | O modelo que o app vai usar |
| `letras.json` | Ordem das classes, versão da normalização e limiar |

Para usar o modelo, reinicie o `npm run dev` na pasta `app/`: ele copia os dois últimos para o app.

## Sinais

Os sinais têm outra rede, treinada com um conjunto público (veja [docs/sinais.md](../docs/sinais.md#repetir)):

| Arquivo | O que faz |
|---|---|
| `conjunto_uece.py` | Lê as gravações e diz quem aparece em cada uma |
| `trecho_de_sinal.py` | Recorta o sinal e prepara a entrada da rede (mesma conta de `app/src/vocabulario/trecho.ts`) |
| `treinar_sinais.py` | Treina, avalia por pessoa e grava `sinais.onnx`, `sinais.json` e `relatorio-sinais.md` |
| `exemplos_de_sinais.py` | Separa uma gravação de cada sinal para o app mostrar (`exemplos.json`) |

## Testar

```powershell
.venv\Scripts\python -m pytest
```

Os testes usam mãos inventadas, então não medem a qualidade do reconhecimento. Alguns comparam Python com TypeScript e precisam do Node 22.18 ou mais novo.
