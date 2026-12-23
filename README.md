# TradutordeLibras

[![Testes](https://github.com/ZaionLuz/TradutordeLibras/actions/workflows/testes.yml/badge.svg)](https://github.com/ZaionLuz/TradutordeLibras/actions/workflows/testes.yml)

Lê o **alfabeto manual de Libras** e **28 sinais** pela webcam, monta o texto e fala. Tudo roda no navegador.

**[Abrir o site](https://zaionluz.github.io/TradutordeLibras/)** (precisa de uma webcam; a imagem não sai do seu computador)

[![O app escreve LIBRAS: a câmera mostra a letra S com 21 pontos e, embaixo, cada letra aparece com a sua mão](docs/app-em-uso.png)](https://zaionluz.github.io/TradutordeLibras/)

<sub>Para não mostrar ninguém, a imagem usa uma mão desenhada, com os pontos dela, no lugar da câmera.</sub>

Apesar do nome do repositório, ele **não é um tradutor de Libras**. Libras é uma língua com gramática própria, que usa também o corpo e o rosto. Ele lê uma coisa por vez, e não entende frases:

- as **27 letras** do alfabeto manual: 13 com uma rede neural, medida em fotos, e 14 com regras, cujo acerto com pessoas ainda não foi medido;
- **28 sinais** de uma lista fechada, com outra rede, medida em gravações de pessoas que ela não conhecia.

## O que ele faz

- Mostra os 21 pontos da mão, a letra reconhecida e a confiança.
- Põe a letra no texto quando ela fica parada por cerca de 1 segundo. Tem espaço, apagar e limpar.
- Segue o caminho da mão nas letras que têm movimento, como o J e o Z.
- No modo Sinais, lê o movimento inteiro das duas mãos e escreve o sinal quando elas param.
- Fala o texto em português do Brasil e copia para colar em outro lugar.
- Mostra "não reconhecido" quando a confiança é baixa, em vez de chutar.
- Ensina a fazer cada letra, com desenhos para a mão direita e a esquerda, e cada sinal, com um exemplo animado.
- No modo Praticar, pede uma letra ou um sinal por vez, dá um tempo para fazer e mostra o placar no fim, com o que faltou. O placar fica só na página, e dá para copiar.
- Tem uma [tela de revisão](https://zaionluz.github.io/TradutordeLibras/?revisar), para quem sabe Libras dizer o que está certo e o que precisa mudar.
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
    p2 --> regras["Regras: dedos esticados<br/>e caminho da mão"] --> txt
  end
  treino --> site
```

- **Pontos, não imagem.** A rede recebe só a posição dos 21 pontos, então é pequena (78 KB) e não vê o fundo, a roupa nem a pele.
- **Normalização.** Os pontos são contados a partir do pulso e divididos pelo tamanho da mão, e a mão esquerda é espelhada. Longe ou perto, direita ou esquerda, o mesmo sinal gera quase os mesmos números.
- **Rede onde há fotos, regras onde não há.** A rede lê A B C D E I L O R S U V W. Sem fotos públicas válidas das outras, F G M N P Q T X Y saem de regras sobre os dedos, e Ç H J K Z, do caminho que a mão faz.
- **Sinais são movimento.** Um sinal vira 32 passos no tempo, com as duas mãos, e uma rede de convolução (353 KB) lê o conjunto. Ela também aprendeu a recusar sinais que não estão na lista.
- **Python e TypeScript iguais.** O treino e o site fazem essa conta em linguagens diferentes. Os dois passam pelos mesmos casos de teste, em `fixtures/`.

O porquê de cada escolha está em [docs/decisoes.md](docs/decisoes.md).

## Resultados

| Letras | Quem lê | O que foi medido |
|---|---|---|
| A B C D E I L O R S U V W | Rede neural | Média de 95,4%, de 73,4% (O) a 100% (S), em 3.646 mãos de fotos públicas |
| Ç J Z | Regras de movimento | 88 de 88 no último lote de fotos reais **movidas por programa** diante do detector; duas cenas de J de um lote anterior ainda falham |
| H K | Regras de movimento | De 94% a 98% em simulação com pontos, sem passar pelo detector |
| F G M N P Q T X Y | Regras sobre os dedos | O acerto **não foi medido**: faltam fotos dessas letras |

Os sinais, em gravações do conjunto LIBRAS-EQT-UECE, sempre com uma pessoa que a rede não viu:

| Sinal da lista | Taxa |
|---|---|
| Escrito certo | 76,9% |
| Sem resposta | 22,9% |
| Escrito errado | 0,1% |

De cada 100 gravações de sinais **fora** da lista, 9 foram aceitas por engano. Isso não foi medido com a câmera do site. O resultado de cada sinal e como a medida foi feita estão em [docs/sinais.md](docs/sinais.md).

O modelo das letras é **provisório** e o número dele é otimista: treino e teste vêm das mesmas sequências de fotos, e o conjunto não diz quantas pessoas aparecem. Nos movimentos, nenhuma pessoa de verdade foi filmada. Com webcam, só o autor usou o app até agora: funcionou, mas os acertos não foram contados. Detalhes em [resultados](docs/resultados-provisorios.md).

## Limitações

- As 14 letras lidas por regras precisam de teste com pessoas fazendo o sinal.
- O M sai menos que as outras letras de mão virada: em 20 fotos de W de cabeça para baixo, o detector achou a mão em 16, e a regra leu M em 12. Nas outras ela não chutou nada.
- O J pode falhar se a curva for curta, e o Z podia não sair quando a mão começava o movimento logo. Isso foi ajustado: os três casos que falhavam saíram em 15 de 15 repetições no navegador. Com o computador ocupado por um jogo, o Z e o J ainda falharam uma vez. Num computador lento, que lê perto de 20 imagens por segundo, as letras com movimento falham mais.
- Dos sinais, só conhece os 28 da lista. Ele deixa passar cerca de um em cada quatro, e com a webcam pode ser pior.
- O modelo das letras não conhece "nenhum sinal": uma mão qualquer, ou uma letra que ele não aprendeu, pode sair como uma letra. Em gravações de sinais, que não são soletração, o app escreveu cerca de uma letra por minuto, quase sempre um Ç quando a mão tremia ([medida](docs/resultados-provisorios.md#mãos-que-não-estão-soletrando)).
- Não foi medido com pessoas diferentes.
- Nenhuma pessoa surda ou fluente em Libras revisou os desenhos, os exemplos nem os textos. Se você sabe Libras, [pode revisar](docs/revisao.md).
- Não lê frases nem expressão facial.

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

Os testes rodam com `npm test` em `app/` e `python -m pytest` em `treino/`, e o GitHub os repete a cada envio.

O modelo não vem no repositório: sem ele, o app mostra os pontos e avisa que não reconhece letras. Para gerar um, veja [treino/README.md](treino/README.md).

| Pasta | Conteúdo |
|---|---|
| [`app/`](app/README.md) | Site (Vite, React, TypeScript) |
| [`treino/`](treino/README.md) | Treino do modelo (Python, PyTorch) |
| `fixtures/` | Casos inventados que testam TypeScript e Python |
| `dados/` | Amostras e pontos, que ficam só no computador |
| `docs/` | [Decisões](docs/decisoes.md), [conjuntos de dados](docs/datasets.md), [coleta](docs/coleta.md), [resultados das letras](docs/resultados-provisorios.md), [leitura de sinais](docs/sinais.md) e [revisão](docs/revisao.md) |

## Créditos

- Fotos do treino: [Brazilian Sign Language Alphabet](https://doi.org/10.17632/k4gs3bmx5k.5), de Passos, Fernandes e Comunello (CC BY 4.0), que reúne imagens do ASL Alphabet, do Kaggle. O que cada licença diz está em [docs/datasets.md](docs/datasets.md).
- Sinais e exemplos animados: [LIBRAS-EQT-UECE](https://doi.org/10.5281/zenodo.21398895), da Universidade Estadual do Ceará (**CC BY-NC 4.0**), adaptado. A rede dos sinais e os exemplos do site só podem ter **uso não comercial**.
- [MediaPipe](https://github.com/google-ai-edge/mediapipe), do Google (Apache 2.0), e [ONNX Runtime](https://github.com/microsoft/onnxruntime), da Microsoft (MIT).
- Letra [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), do Braille Institute (OFL 1.1).

## Licença

O código e os desenhos deste repositório têm a [licença MIT](LICENSE): pode usar, mudar e distribuir, desde que mantenha o aviso com o nome do autor. Ela **não** cobre:

- a rede dos sinais e os exemplos animados, que estão no site e vêm do LIBRAS-EQT-UECE: só uso não comercial (CC BY-NC 4.0);
- o modelo das letras, que está no site e segue as condições das fotos do treino, explicadas em [docs/datasets.md](docs/datasets.md);
- o detector de mãos, em `app/public/models/`, que é do Google (Apache 2.0).
