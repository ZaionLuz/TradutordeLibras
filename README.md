# TradutordeLibras

Reconhecedor do **alfabeto manual de Libras** que roda no navegador: a webcam lê a mão, o app identifica a letra e monta um texto que pode ser falado em voz alta.

Este projeto **não é um tradutor de Libras**. Libras é uma língua com gramática própria; a versão 1 reconhece apenas letras sem movimento.

## Situação

O aplicativo liga a webcam, mostra os pontos da mão, reconhece a letra, monta palavras e fala o texto. Também mostra como fazer cada sinal e coleta amostras.

O modelo é **provisório**: foi treinado com fotos de um conjunto público ([como gerar](docs/datasets.md)) e conhece 13 letras (A B C D E I L O R S U V W). Uma pessoa usou o app com a webcam e contou que funcionou bem, sem contar os acertos por letra; o modelo atual, treinado depois disso, ainda não foi testado com a mão de uma pessoa. O modelo não vem no repositório: sem gerá-lo ou treinar um próprio, o app **não reconhece letras**. Ainda não há amostras de pessoas.

Para rodar, veja [app/README.md](app/README.md). Para coletar amostras, [docs/coleta.md](docs/coleta.md). Para treinar, [treino/README.md](treino/README.md).

## Versão 1

- Reconhecer 20 letras sem movimento: A B C D E F G I L M N O P Q R S T U V W.
- Classe extra "nenhum sinal"; com confiança baixa, mostrar "não reconhecido".
- Montar palavras: a letra entra quando fica estável por cerca de 1 segundo. Espaço, apagar e limpar.
- Falar o texto em português (pt-BR).
- Mostrar os pontos da mão, a letra prevista e a confiança.

Ficam para a fase 2 as letras com movimento: Ç H J K X Y Z. Por isso a versão 1 não consegue escrever palavras que usem essas letras.

Fora da versão 1: frases, gramática, expressão facial, login, backend e app mobile.

## Como funciona

1. O MediaPipe Hand Landmarker encontra 21 pontos na mão.
2. Os pontos são normalizados (relativos ao pulso, na escala da mão, mão esquerda espelhada).
3. Uma rede neural pequena (MLP), treinada em PyTorch, classifica os pontos.
4. O modelo é exportado em ONNX e roda no navegador com onnxruntime-web.

## Privacidade e acessibilidade

- A imagem da câmera não sai do navegador.
- A coleta de dados guarda só os pontos da mão, nunca foto ou vídeo, e pede consentimento.
- Amostras de pessoas não são enviadas para o GitHub.
- Interface com bom contraste, uso por teclado e nada que dependa só de som.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `app/` | Aplicativo web (Vite, React, TypeScript) |
| `treino/` | Treino do modelo (Python, PyTorch) |
| `fixtures/` | Dados inventados para testar TypeScript e Python com os mesmos casos |
| `dados/amostras/` | Amostras coletadas (ignoradas pelo git) |
| `dados/publico/` | Pontos tirados de conjuntos públicos (ignorados pelo git) |
| `docs/` | Decisões e fontes |

## Etapas

- [x] 0. Repositório, estrutura de pastas e README inicial
- [x] 1. Webcam e pontos da mão na tela
- [x] 2. Tela de coleta e exportação
- [ ] 3. Treino, com acurácia por letra e matriz de confusão (só há o modelo provisório; falta treinar com amostras de pessoas)
- [x] 4. Modelo rodando ao vivo no navegador (com o modelo provisório)
- [x] 5. Montagem de palavras, voz e visual
- [ ] 6. README final com demo, arquitetura, resultados e limitações

## Resultados

Só há os do modelo provisório ([detalhes](docs/resultados-provisorios.md)): média de 95,4% nas 13 letras, de 73,4% (O) a 100% (S). É um número **otimista**: treino e teste vêm das mesmas sequências de fotos de um conjunto público, e ele não diz como o modelo se sai com a sua mão.
