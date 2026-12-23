# Resultados do modelo provisório

Cópia do `relatorio.md` gerado pelo treino, com o teste no app no final. **A acurácia é otimista:** treino e teste vêm das mesmas sequências de fotos, e ela não diz como o modelo se sai com a sua mão. Como gerar de novo: [datasets.md](datasets.md).

- Data: 2026-12-22
- Pessoas: não informado (conjunto público)
- Fonte: Brazilian Sign Language Alphabet, DOI 10.17632/k4gs3bmx5k.5 (licença declarada: CC BY 4.0 no Mendeley; MIT no GitHub dos autores; fotos de origem declaradas GPL 2 no Kaggle)
- Blocos de fotos: 63
- Amostras: 3646
- Amostras repetidas ignoradas: 0
- MediaPipe: 1.5.0
- Épocas de treino: 100

> **Atenção:** Modelo provisório, treinado com fotos de um conjunto público que não diz quantas pessoas aparecem: não prova que funciona com a sua mão. O modelo não conhece “nenhum sinal”: uma mão parada, ou uma letra que ele não aprendeu, pode sair como uma letra.

Avaliação por blocos: as fotos de cada letra, na ordem dos arquivos, foram divididas em blocos, e cada bloco foi testado por um modelo que não o viu. Treino e teste vêm do mesmo conjunto de fotos.

## Acurácia por letra

| letra | acurácia | amostras | blocos | pessoas |
|---|---|---|---|---|
| A | 98,8% | 484 | 5 | não informado |
| B | 99,8% | 565 | 5 | não informado |
| C | 99,0% | 490 | 5 | não informado |
| D | 97,8% | 492 | 5 | não informado |
| E | 97,7% | 555 | 5 | não informado |
| I | 99,1% | 223 | 5 | não informado |
| L | 99,3% | 140 | 5 | não informado |
| O | 73,4% | 64 | 4 | não informado |
| R | 89,9% | 148 | 5 | não informado |
| S | 100,0% | 98 | 4 | não informado |
| U | 94,7% | 133 | 5 | não informado |
| V | 96,3% | 135 | 5 | não informado |
| W | 94,1% | 119 | 5 | não informado |

Média das letras avaliadas: 95,4% (13 de 13).

Sem nenhuma amostra: F, G, M, N, P, Q, T, nenhum.

## Matriz de confusão

Cada linha é a letra certa; cada coluna, a letra que o modelo respondeu. Os números são amostras.

| | A | B | C | D | E | I | L | O | R | S | U | V | W |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **A** | 478 | 2 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **B** | 0 | 564 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| **C** | 0 | 0 | 485 | 2 | 1 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| **D** | 0 | 0 | 6 | 481 | 0 | 0 | 1 | 4 | 0 | 0 | 0 | 0 | 0 |
| **E** | 0 | 5 | 0 | 1 | 542 | 0 | 1 | 3 | 0 | 0 | 0 | 1 | 2 |
| **I** | 0 | 0 | 0 | 0 | 0 | 221 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| **L** | 1 | 0 | 0 | 0 | 0 | 0 | 139 | 0 | 0 | 0 | 0 | 0 | 0 |
| **O** | 0 | 0 | 3 | 14 | 0 | 0 | 0 | 47 | 0 | 0 | 0 | 0 | 0 |
| **R** | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 133 | 0 | 14 | 0 | 0 |
| **S** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 98 | 0 | 0 | 0 |
| **U** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 126 | 0 | 0 |
| **V** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 3 | 130 | 0 |
| **W** | 0 | 2 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 112 |

## Confiança

| limiar | amostras aceitas | acerto nas aceitas |
|---|---|---|
| 0,5 | 99,9% | 97,6% |
| 0,6 | 99,5% | 97,9% |
| 0,7 | 98,8% | 98,1% |
| 0,8 | 98,1% | 98,4% |
| 0,9 | 96,5% | 98,9% |
| 0,95 | 95,0% | 99,2% |

Limiar gravado no modelo: 0,8. Se ele foi escolhido olhando esta tabela, o acerto fica otimista.

O modelo exportado é treinado com todas as amostras. Os números acima vêm de outros modelos, cada um testado no que não viu.

## Mão inclinada

As mesmas mãos de teste, giradas até cada ângulo: 0° é a mão em pé, e os valores positivos inclinam para o lado do polegar. Só conta o acerto com confiança de 0,8 ou mais.

| letra | -20° | 0° | 20° | 40° |
|---|---|---|---|---|
| A | 97,9% | 98,8% | 98,8% | 98,8% |
| B | 99,8% | 99,8% | 99,8% | 99,3% |
| C | 79,8% | 93,1% | 85,7% | 85,3% |
| D | 93,3% | 94,9% | 94,7% | 92,9% |
| E | 96,0% | 96,0% | 96,2% | 96,0% |
| I | 98,7% | 98,7% | 98,7% | 98,7% |
| L | 85,7% | 90,7% | 90,7% | 90,7% |
| O | 28,1% | 67,2% | 60,9% | 50,0% |
| R | 87,2% | 87,2% | 89,2% | 81,8% |
| S | 82,7% | 89,8% | 100,0% | 100,0% |
| U | 85,0% | 94,0% | 94,0% | 93,2% |
| V | 92,6% | 92,6% | 94,1% | 88,9% |
| W | 95,0% | 93,3% | 93,3% | 94,1% |
| média | 86,3% | 92,0% | 92,0% | 90,0% |

O treino gira cada mão ao acaso, até 30° para cada lado. Sem isso (`INCLINACAO_NO_TREINO = 0`), com as mesmas fotos e a mesma divisão, a média desta tabela era de 34% em -20°, 78% em 0°, 84% em 20° e 45% em 40°. Com a mão em pé, a diferença foi maior em L (40% para 91%), U (35% para 94%), C (43% para 93%) e O (38% para 67%): nas fotos, a mão quase sempre aparece inclinada para o lado do polegar.

Houve um custo: sem girar as mãos de teste, a acurácia de R caiu de 97,3% para 89,9% e a de V, de 100% para 96,3%. O continua a letra mais fraca, com só 64 amostras.

## Letras com movimento

Medido em 23/12/2026. Não há vídeos de pessoas fazendo Ç, H, J, K e Z, então o movimento foi **simulado** de dois jeitos. Os dois passam pelo app inteiro: modelo, regras, movimento e montagem do texto. **Nenhum prova o acerto com uma pessoa se mexendo.**

### Fotos reais movidas diante do detector

Cada foto anda e gira por programa, com borrão, ruído e balanço, e passa pelo detector do app. As cenas abaixo foram sorteadas depois do último ajuste de cada letra, e não serviram para escolher nada.

| Cena | 30 quadros por segundo | 15 quadros por segundo |
|---|---|---|
| Z (fotos de D e de L) | 30 de 30 | 30 de 30 |
| J (fotos de I) | 28 de 28 | 28 de 28 |
| Ç (fotos de C) | 30 de 30 | 30 de 30 |
| C parado: não pode virar Ç | 79 de 79 | 79 de 79 |

- Num lote anterior, já com quase todos os ajustes, o J tinha acertado 20 de 23. Duas dessas cenas ainda falham, porque a curva no fim é curta. Aceitar curvas menores faria a mão que abaixa e descansa virar J mais vezes (de 0,4% para 0,9% ou mais), então o limite ficou.
- Das 57 cenas sem letra (abaixar, descansar, subir ou levantar a mão), uma virou Ç. Foi ela que levou a seguir a ponta do polegar; depois disso, nenhuma falhou.
- Só entram fotos em que o detector acha a mão parada, e saem as cenas em que ele a perde antes do movimento.
- H e K ficam de fora: não há fotos da mão deles.

### Pontos reais movidos por conta

`node scripts/medir-movimento.mjs 2718`, com 300 repetições por caso, refeito depois do ajuste do Z (abaixo). No H e no K, a mão é a de um V real com o polegar do desenho.

| Letra | 30 quadros por segundo | 15 por segundo, pontos tremendo |
|---|---|---|
| Ç | 99,7% | 99,7% |
| H | 97,0% | 95,0% |
| J | 97,7% | 97,0% |
| K | 98,3% | 95,7% |
| Z | 100% | 100% |

Movimentos lidos por engano, em 600 repetições de cada: nenhum ao segurar ou trocar de letra, 1 ao abaixar a mão até sair da imagem, 2 ao abaixar e descansar, 1 ao levantar.

## Teste no app

### Versão de 27 letras, com fotos no lugar da webcam

Em 23/12/2026, no Opera GX sem janela, com a versão de build:

- as 13 letras do modelo saíram certas, em 1,1 a 1,4 s;
- J, Z e Ç, com as fotos se movendo, saíram certos, e "I, soltar, J" escreveu IJ;
- fotos de U, V e L viradas foram lidas como N, P e Q, que têm a mesma forma. A de W de cabeça para baixo devia sair como M, mas o detector não achou a mão nela;
- com três testes rodando ao mesmo tempo, dois de cinco casos começados com o I e terminados em J saíram como I. Sozinhos, os quatro casos de J acertaram nas duas rodadas. Num computador lento o J pode falhar.

Depois do ajuste (a mão de partida precisa ficar parada 0,15 s, antes eram 0,25 s), 20 cenas novas de Z no navegador saíram todas, e 9 de 10 de J. Os três casos repetidos da seção anterior, com 5 repetições, saíram 15 de 15. Numa rodada do Praticar com um jogo aberto, o J e o Z falharam uma vez.

### Mão de cabeça para baixo

20 fotos de cada letra, passadas ao detector em modo de foto, a 180°:

| Foto | Virada vira | Detector achou a mão | Regra leu a letra |
|---|---|---|---|
| W | M | 16 | 12 |
| U | N | 17 | 17 |
| V | N | 15 | 13 |
| L | Q | 20 | 20 |

Em pé, o detector achou 13, 17, 14 e 20. Virar não piora a detecção; o que a regra não leu ficou sem resposta.

### Mãos que não estão soletrando

Em 23/12/2026, o código do app recebeu 892 gravações de sinais e frases do LIBRAS-EQT-UECE (uma em cada seis): 41,7 minutos com a mão visível, de seis pessoas. Nenhuma é soletração, então cada letra escrita é um engano (algumas configurações de mão dos sinais são iguais às de letras).

| Quem escreveu | Letras | Por minuto com mão |
|---|---|---|
| Rede neural | 16 (C 5, D 3, E 2, V 2, B 2, L 1, A 1) | 0,38 |
| Regras sobre os dedos | 0 | 0 |
| Movimento | 39, todas Ç | 0,93 |

Pensamos em treinar a rede com a classe "nenhum sinal", e não fizemos: ela responde por menos de um terço dos enganos, e mudá-la arrisca as letras que já funcionam. Os 39 Ç estão espalhados por 30 sinais e frases, no máximo 3 em cada um. A provável causa é a mão em C se mexendo ou tremendo, que é parecido com o movimento do Ç, mas isso não foi verificado nas gravações.

Isto não mede mãos paradas, descansando ou fazendo gestos comuns diante da webcam.

### Com a webcam e a mão de uma pessoa

Em 22/12/2026, uma pessoa usou o app no Opera GX, com o **modelo anterior**, treinado sem girar as mãos. O relato: o app captou os sinais e funcionou bem, mas alguns sinais foram difíceis de fazer. Os acertos por letra não foram contados.

Em 23/12/2026, a mesma pessoa usou a versão com as 27 letras e os 28 sinais e disse que está tudo funcionando. Também é só um relato: não anotamos quais letras e sinais foram feitos.

**Falta testar** com a webcam e a mão de pessoas diferentes, contando os acertos por letra e por sinal.

### O Z, repetido

Também em 23/12/2026, três cenas de Z (fotos reais movidas por programa) foram repetidas 5 vezes na versão publicada e 5 na seguinte, que não mudou a leitura. Em cada uma, o Z não saiu em 4 de 15 tentativas. O "88 de 88" que aparece no README vem de outro lote, então o Z é menos confiável do que aquele número sugere.

### Versão de 13 letras, com fotos no lugar da webcam

A webcam foi trocada por um canvas com fotos do próprio conjunto, lidas pelo detector real. Para cada letra foi usada a foto do meio, na ordem da numeração. Como o modelo treinou com essas fotos, isto testa o caminho, **não a precisão**.

#### Versão de 13 letras, com o modelo atual: Opera GX sem janela, 22/12/2026

| foto mostrada | o que a tela disse |
|---|---|
| A, B, C, D, E, I, L, O, R, S, U, V, W | a letra certa em duas rodadas (de 97% a 99% de confiança), escrita em 1,1 a 1,3 s |
| M (`M722`) e N (`N19`), que o modelo não aprendeu | **E**, com 90% e 99%, e a letra entrou no texto |
| outra de M (`M26`) e o quadro vazio | nenhuma mão na imagem |

#### Modelo anterior: Edge sem janela, 22/12/2026

O detector analisou de 39 a 50 quadros por segundo nas letras (25 na primeira, A; 18 na foto de M).

| foto mostrada | o que a tela disse |
|---|---|
| A, B, C, D, E, I, L, O, R, S, U, V, W | a letra certa (de 95% a 99% de confiança), escrita em cerca de 1,1 s (a primeira, A, em 1,5 s) |
| M (`M722`), que o modelo não aprendeu | **E**, com 97%, e a letra entrou no texto |
| quadro vazio | nenhuma mão na imagem |

#### Modelo anterior: navegador embutido usado no desenvolvimento, com o painel oculto

A página rodava a cerca de 1 quadro por segundo. O que foi diferente:

- a foto de O (`O414`) e a de M (`M722`) saíram como “Nenhuma mão na imagem”;
- as letras levaram de 4,5 a 6 s para entrar (medido em I, L, R, S, U e V), porque cada leitura vale no máximo 0,25 s;
- numa rodada logo depois de recarregar a página, as fotos de A, B, C, D, E, I e L também saíram como “Nenhuma mão na imagem”; repetidas em seguida, saíram certas. A causa não foi identificada, e não aconteceu na única rodada feita no Edge.

Também foram mostradas a primeira foto de M e a de N em que o detector acha a mão analisando a foto parada: `M26` saiu como “Nenhuma mão na imagem”, e `N19`, como **E**, com 98%.
