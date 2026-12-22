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
| E | 97,8% | 555 | 5 | não informado |
| I | 99,1% | 223 | 5 | não informado |
| L | 100,0% | 140 | 5 | não informado |
| O | 54,7% | 64 | 4 | não informado |
| R | 97,3% | 148 | 5 | não informado |
| S | 98,0% | 98 | 4 | não informado |
| U | 91,7% | 133 | 5 | não informado |
| V | 100,0% | 135 | 5 | não informado |
| W | 94,1% | 119 | 5 | não informado |

Média das letras avaliadas: 94,5% (13 de 13).

Sem nenhuma amostra: F, G, M, N, P, Q, T, nenhum.

## Matriz de confusão

Cada linha é a letra certa; cada coluna, a letra que o modelo respondeu. Os números são amostras.

| | A | B | C | D | E | I | L | O | R | S | U | V | W |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **A** | 478 | 0 | 1 | 1 | 1 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 |
| **B** | 0 | 564 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| **C** | 0 | 0 | 485 | 2 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 |
| **D** | 0 | 0 | 9 | 481 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| **E** | 0 | 4 | 1 | 1 | 543 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 4 |
| **I** | 0 | 0 | 0 | 0 | 1 | 221 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| **L** | 0 | 0 | 0 | 0 | 0 | 0 | 140 | 0 | 0 | 0 | 0 | 0 | 0 |
| **O** | 0 | 0 | 4 | 19 | 1 | 0 | 0 | 35 | 5 | 0 | 0 | 0 | 0 |
| **R** | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 144 | 0 | 3 | 0 | 0 |
| **S** | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 96 | 0 | 0 | 0 |
| **U** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 122 | 1 | 0 |
| **V** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 135 | 0 |
| **W** | 0 | 1 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 112 |

## Confiança

| limiar | amostras aceitas | acerto nas aceitas |
|---|---|---|
| 0,5 | 99,8% | 97,6% |
| 0,6 | 99,4% | 97,9% |
| 0,7 | 99,0% | 98,1% |
| 0,8 | 98,2% | 98,4% |
| 0,9 | 97,0% | 98,8% |
| 0,95 | 95,6% | 99,2% |

Limiar gravado no modelo: 0,8. Se ele foi escolhido olhando esta tabela, o acerto fica otimista.

O modelo exportado é treinado com todas as amostras. Os números acima vêm de outros modelos, cada um testado no que não viu.

## Teste no app

Em 22/12/2026, com o modelo carregado, a webcam foi trocada por um canvas com fotos do próprio conjunto, lidas pelo detector real. Para cada letra foi usada a foto do meio, na ordem da numeração. Como o modelo treinou com essas fotos, isto testa o caminho, **não a precisão**.

### No Edge sem janela

O detector analisou de 39 a 50 quadros por segundo nas letras (25 na primeira, A; 18 na foto de M).

| foto mostrada | o que a tela disse |
|---|---|
| A, B, C, D, E, I, L, O, R, S, U, V, W | a letra certa (de 95% a 99% de confiança), escrita em cerca de 1,1 s (a primeira, A, em 1,5 s) |
| M (`M722`), que o modelo não aprendeu | **E**, com 97%, e a letra entrou no texto |
| quadro vazio | nenhuma mão na imagem |

### No navegador embutido usado no desenvolvimento, com o painel oculto

A página rodava a cerca de 1 quadro por segundo. O que foi diferente:

- a foto de O (`O414`) e a de M (`M722`) saíram como “Nenhuma mão na imagem”;
- as letras levaram de 4,5 a 6 s para entrar (medido em I, L, R, S, U e V), porque cada leitura vale no máximo 0,25 s;
- numa rodada logo depois de recarregar a página, as fotos de A, B, C, D, E, I e L também saíram como “Nenhuma mão na imagem”; repetidas em seguida, saíram certas. A causa não foi identificada, e não aconteceu na única rodada feita no Edge.

Também foram mostradas a primeira foto de M e a de N em que o detector acha a mão analisando a foto parada: `M26` saiu como “Nenhuma mão na imagem”, e `N19`, como **E**, com 98%.

**Falta testar** com a webcam e a mão de uma pessoa.
