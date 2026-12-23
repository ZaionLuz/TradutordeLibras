# Caminho para ler sinais

Hoje o app lê letras. Este documento diz o que falta para ler **sinais** de Libras e o que não dá para prometer.

## O que é possível

| Meta | Situação |
|---|---|
| Soletrar com as 27 letras | Feito, falta medir com pessoas |
| Um vocabulário fechado, com algumas dezenas de sinais isolados | Possível com dados públicos |
| Um conjunto fechado de frases prontas | Possível, com menos dados e mais risco |
| Traduzir qualquer conversa em Libras | **Fora do alcance deste projeto** |

Uma tradução de verdade depende da gramática da Libras, do rosto, do corpo e do espaço em volta de quem sinaliza, com muito mais dados e pessoas surdas na equipe. Regras escritas à mão funcionaram para letras porque cada uma é uma forma ou um traço simples. Para sinais, não: sem exemplos reais, seria inventar.

## O que muda no app

- **Duas mãos e o corpo.** Muitos sinais usam as duas mãos ou tocam o rosto e o peito. Os 21 pontos de uma mão não bastam: entram os da outra mão e os do tronco.
- **Tempo.** A entrada deixa de ser um quadro e passa a ser um trecho de 1 a 3 segundos.
- **Outra rede.** Uma que lê sequências, ainda pequena o bastante para o navegador.
- **"Nenhum sinal".** Precisa de exemplos de pessoas paradas ou fazendo outra coisa, para o app não chutar.

## Os dados

| Conjunto | A favor | Contra |
|---|---|---|
| LIBRAS-EQT-UECE | 55 sinais e 123 frases, com os pontos já extraídos (773,6 MB) | Só 5 pessoas; a licença diverge entre o Zenodo e o artigo |
| MINDS-Libras | 12 pessoas e licença clara | Só 20 sinais, e cerca de 60 GB de vídeo para processar |

A escolha é começar pelo da UECE. Até a licença ser esclarecida, ele deve ser tratado como **uso não comercial**. O Zenodo bloqueia downloads automáticos nesta rede, então o arquivo `Landmarks.zip` precisa ser baixado pelo navegador, na [página do conjunto](https://zenodo.org/records/20497363).

## As etapas

1. Baixar o arquivo e conferir se ele diz **quem** aparece em cada gravação. Sem isso, não dá para testar por pessoa.
2. Treinar com os 55 sinais isolados, deixando uma pessoa de fora por vez.
3. Pôr no site só os sinais que passarem de um corte fixado antes: 80% com pessoas que o modelo não viu.
4. Mostrar o vocabulário na tela, para ninguém esperar que o app conheça outros sinais.
5. Pedir a uma pessoa surda ou fluente que teste e revise.

Como referência, um [estudo com o MINDS-Libras](https://arxiv.org/abs/2404.19148) relata cerca de 93% deixando uma pessoa de fora por vez, com 20 sinais. Com mais sinais e menos pessoas, o esperado é menos que isso.
