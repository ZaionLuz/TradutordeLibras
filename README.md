# TradutordeLibras

Lê o **alfabeto manual de Libras** pela webcam, monta a palavra e fala o texto. Tudo roda no navegador.

**[Abrir o site](https://zaionluz.github.io/TradutordeLibras/)** (precisa de uma webcam; a imagem não sai do seu computador)

[![Seis mãos desenhadas soletram LIBRAS](app/public/compartilhar.png)](https://zaionluz.github.io/TradutordeLibras/)

Apesar do nome do repositório, ele **não é um tradutor de Libras**. Libras é uma língua com gramática própria, que usa também o corpo e o rosto. A versão atual lê 13 letras que não têm movimento: A B C D E I L O R S U V W.

## O que ele faz

- Mostra os 21 pontos da mão, a letra reconhecida e a confiança.
- Põe a letra no texto quando ela fica parada por cerca de 1 segundo. Tem espaço, apagar e limpar.
- Fala o texto em português do Brasil.
- Mostra "não reconhecido" quando a confiança é baixa, em vez de chutar.
- Ensina a fazer cada letra, com desenhos para a mão direita e a esquerda.
- Coleta amostras para treinar um modelo próprio, com consentimento e só com os pontos da mão.

## Como funciona

```mermaid
flowchart TB
  subgraph treino ["Treino: uma vez, no computador"]
    direction LR
    fotos["Fotos de um<br/>conjunto público"] --> p1["MediaPipe:<br/>21 pontos da mão"] --> n1["Normalização<br/>em Python"] --> rede["Rede pequena<br/>em PyTorch"] --> onnx["Modelo<br/>em ONNX"]
  end
  subgraph site ["Site: a cada quadro, no navegador"]
    direction LR
    cam["Webcam"] --> p2["MediaPipe:<br/>21 pontos da mão"] --> n2["Normalização<br/>em TypeScript"] --> ort["Modelo no<br/>ONNX Runtime Web"] --> txt["Palavra<br/>e voz"]
  end
  treino --> site
```

- **Pontos, não imagem.** A rede recebe só a posição dos 21 pontos, então é pequena (66 KB) e não vê o fundo, a roupa nem a pele.
- **Normalização.** Os pontos são contados a partir do pulso e divididos pelo tamanho da mão, e a mão esquerda é espelhada. Longe ou perto, direita ou esquerda, o mesmo sinal gera quase os mesmos números.
- **Python e TypeScript iguais.** O treino e o site fazem essa conta em linguagens diferentes. Os dois passam pelos mesmos casos de teste, em `fixtures/`.

O porquê de cada escolha está em [docs/decisoes.md](docs/decisoes.md).

## Resultados

O modelo é **provisório**. A média é de **95,4%** nas 13 letras, de 73,4% (O) a 100% (S), medida em 3.646 mãos de um conjunto público de fotos. Veja a [tabela por letra e a matriz de confusão](docs/resultados-provisorios.md).

É um número otimista: treino e teste vêm das mesmas sequências de fotos, e o conjunto não diz quantas pessoas aparecem. Com webcam, só uma pessoa usou o app até agora, com o modelo anterior, e os acertos não foram contados.

## Limitações

- Faltam 14 letras: F G M N P Q T, sem movimento, e Ç H J K X Y Z, com movimento.
- O modelo não conhece "nenhum sinal": uma mão qualquer, ou uma letra que ele não aprendeu, pode sair como uma letra.
- Não foi medido com pessoas diferentes.
- Nenhuma pessoa surda ou fluente em Libras revisou os desenhos nem os textos.
- Não lê sinais, frases nem expressão facial.

## Privacidade e acessibilidade

- A imagem da câmera não é enviada nem gravada, e uma regra da página bloqueia conexões para outros sites.
- A coleta guarda só os pontos da mão, nunca foto ou vídeo, em um arquivo que fica com quem coletou.
- Funciona por teclado, tem textos para leitor de tela, bom contraste e nada que dependa só de som.

## Rodar no computador

Precisa do Node 22.12 ou mais novo.

```
cd app
npm install
npm run dev
```

O modelo não vem no repositório: sem ele, o app mostra os pontos e avisa que não reconhece letras. Para gerar um, veja [treino/README.md](treino/README.md).

| Pasta | Conteúdo |
|---|---|
| [`app/`](app/README.md) | Site (Vite, React, TypeScript) |
| [`treino/`](treino/README.md) | Treino do modelo (Python, PyTorch) |
| `fixtures/` | Casos inventados que testam TypeScript e Python |
| `dados/` | Amostras e pontos, que ficam só no computador |
| `docs/` | [Decisões](docs/decisoes.md), [conjuntos de dados](docs/datasets.md), [coleta](docs/coleta.md) e [resultados](docs/resultados-provisorios.md) |

## Créditos

- Fotos do treino: [Brazilian Sign Language Alphabet](https://doi.org/10.17632/k4gs3bmx5k.5), de Passos, Fernandes e Comunello (CC BY 4.0), que reúne imagens do ASL Alphabet, do Kaggle. O que cada licença diz está em [docs/datasets.md](docs/datasets.md).
- [MediaPipe](https://github.com/google-ai-edge/mediapipe), do Google (Apache 2.0), e [ONNX Runtime](https://github.com/microsoft/onnxruntime), da Microsoft (MIT).
- Letra [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), do Braille Institute (OFL 1.1).
