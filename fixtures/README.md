# fixtures

Dados inventados, sem nada de pessoas, usados pelos testes em Python e em TypeScript.

## normalizacao.json

Casos que as duas normalizações precisam reproduzir. Os valores esperados saem de contas feitas à mão, não de nenhuma das implementações.

Mão inventada numa imagem 200×100: o ponto `i` fica em `x = 0,5 + 0,01·i`, `y = 0,5 − 0,02·i` e `z = 0,005·i`; o ponto 9 fica em `(0,5; 0,3; 0)`.
Em pixels e relativo ao pulso, o ponto `i` é `(2i; −2i; i)` e o ponto 9 é `(0; −20; 0)`. A escala é 20 e o resultado é `(i/10; −i/10; i/20)`, com `(0; −1; 0)` no ponto 9.

Casos: mão direita; mão esquerda espelhada (`x → 1 − x`); mão deslocada na imagem; imagem 400×200; imagem 100×100, em que o resultado passa a ser `(i/20; −i/10; i/40)`.

## exemplo-de-coleta.json

Um arquivo no formato exportado pela tela de coleta. O teste em TypeScript (`app/src/coleta/contrato.test.ts`) confere que o app gera exatamente este conteúdo, e o teste em Python (`treino/testes/test_dados.py`) confere que o treino o lê.
