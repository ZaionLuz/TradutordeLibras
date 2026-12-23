# Leitura de sinais

Além das letras, o app lê **28 sinais** isolados de Libras, um por vez. Este documento diz como, quanto ele acerta e o que não dá para prometer.

| Meta | Situação |
|---|---|
| Soletrar com as 27 letras | Feito, falta medir com pessoas |
| Uma lista fechada de sinais isolados | Feito com 28 sinais, medido em gravações; **falta medir com a câmera do site** |
| Um conjunto fechado de frases prontas | Não feito |
| Traduzir qualquer conversa em Libras | **Fora do alcance deste projeto** |

Uma tradução de verdade depende da gramática da Libras, do rosto, do corpo e do espaço em volta de quem sinaliza, com muito mais dados e pessoas surdas na equipe.

## Resultado

Medido nas gravações do conjunto, sempre com uma pessoa que a rede não viu no treino. A escolha dos sinais e do limiar também foi refeita sem ela.

| O que acontece | Taxa |
|---|---|
| Escreve o sinal certo | 76,9% |
| Não responde ("Não reconhecido") | 22,9% |
| Escreve um sinal errado | 0,1% (1 de 767 gravações) |
| Aceita um sinal que não está na lista | 9,4% (de 276 gravações) |

O acerto por pessoa vai de 62,9% a 87,0%. Com metade dos quadros por segundo, como numa câmera lenta, o acerto é de 74,6%. Com as mãos trocadas (canhotos), 77,8%, mas a rede aceita mais sinais de fora da lista: 13,4%.

As mesmas gravações também passaram pelo código do site, quadro a quadro, e cada pessoa foi lida pela rede que não a viu. Dos 28 sinais finais, o site escreveu certo 76,5% a 30 quadros por segundo e 78,4% a 15. Esse número é um pouco favorável, porque a lista final foi escolhida olhando as seis pessoas.

**O que isso não prova:**

- As gravações têm fundo, luz e distância parecidos, e os pontos já vêm prontos, de outra versão do detector. Com uma webcam comum, o acerto pode ser bem menor. Ninguém mediu ainda.
- São só seis pessoas, filmadas da cabeça à cintura. Perto demais da câmera, uma das mãos pode sair da imagem.
- Nenhuma pessoa surda ou fluente em Libras revisou a lista, os exemplos nem os textos.
- Um sinal pode ter outra forma em outra região.

## Os sinais

A regra foi escrita antes dos resultados: entra no app o sinal com **80% de acerto na média e pelo menos 50% com cada pessoa**, medido em quem a rede não viu. Aqui o acerto conta o sinal mais provável, sem o limiar de confiança. Os 44 sinais juntos têm média de 84,3%, e 28 passaram.

| sinal | acerto | A | B | C | D | E | F | no app |
|---|---|---|---|---|---|---|---|---|
| ALGUNS | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | sim |
| CAIR | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | sim |
| CÔMODO | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | sim |
| DEZ | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | 100,0% | sim |
| HAVER | 100,0% | — | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | sim |
| INFORMAR | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | sim |
| INTERVENÇÃO | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | sim |
| JÁ | 100,0% | — | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | sim |
| QUERO | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | — | sim |
| SOLICITAR | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | sim |
| TERCEIROS | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | sim |
| TODA | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | sim |
| TRINTA | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | 100,0% | sim |
| URGÊNCIA | 100,0% | — | 100,0% | 100,0% | 100,0% | 100,0% | 100,0% | sim |
| VENCIMENTO | 100,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | 100,0% | sim |
| DIGITAL | 96,7% | 83,3% | 100,0% | 100,0% | — | 100,0% | 100,0% | sim |
| E-MAIL | 96,7% | 100,0% | 83,3% | 100,0% | 100,0% | 100,0% | — | sim |
| RUA | 96,7% | 100,0% | 100,0% | 100,0% | 83,3% | — | 100,0% | sim |
| WHATSAPP | 96,7% | 100,0% | 100,0% | 100,0% | 100,0% | 83,3% | — | sim |
| ÁRVORE | 96,7% | 100,0% | 100,0% | 100,0% | 83,3% | — | 100,0% | sim |
| SIM | 93,3% | 100,0% | 100,0% | 100,0% | 100,0% | 66,7% | — | sim |
| DATA | 90,0% | 100,0% | 50,0% | 100,0% | — | 100,0% | 100,0% | sim |
| INSTÁVEL | 90,0% | 83,3% | 100,0% | 100,0% | 66,7% | — | 100,0% | sim |
| MENOS | 90,0% | 66,7% | 100,0% | 100,0% | 83,3% | — | 100,0% | sim |
| PÁGINA | 90,0% | — | 83,3% | 100,0% | 66,7% | 100,0% | 100,0% | sim |
| SERVIÇO | 86,7% | 100,0% | 100,0% | 100,0% | 100,0% | — | 33,3% | não |
| MAIS | 83,3% | 100,0% | 16,7% | 100,0% | 100,0% | — | 100,0% | não |
| PAGO | 83,3% | — | 100,0% | 83,3% | 50,0% | 100,0% | 83,3% | sim |
| AINDA | 80,0% | — | 66,7% | 100,0% | 50,0% | 100,0% | 83,3% | sim |
| CADASTRAR | 80,0% | 50,0% | 83,3% | 100,0% | — | 83,3% | 83,3% | sim |
| POSTE | 80,0% | 0,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | não |
| QUINZE | 80,0% | 100,0% | 100,0% | 100,0% | — | 100,0% | 0,0% | não |
| FALTAR | 76,7% | 100,0% | 100,0% | 0,0% | 83,3% | — | 100,0% | não |
| PRÓXIMA | 76,7% | — | 100,0% | 83,3% | 100,0% | 100,0% | 0,0% | não |
| MOTIVO | 73,3% | 66,7% | 83,3% | 100,0% | 16,7% | — | 100,0% | não |
| RAIO | 73,3% | 83,3% | 100,0% | 16,7% | 66,7% | — | 100,0% | não |
| ANTERIOR | 70,0% | — | 83,3% | 66,7% | 66,7% | 83,3% | 50,0% | não |
| COMUM | 63,3% | — | 0,0% | 16,7% | 100,0% | 100,0% | 100,0% | não |
| OSCILAR | 61,7% | 58,3% | 75,0% | 41,7% | 75,0% | — | 58,3% | não |
| LUZ | 60,0% | 100,0% | 100,0% | 100,0% | 0,0% | — | 0,0% | não |
| MESMO | 60,0% | 100,0% | 100,0% | 100,0% | 0,0% | — | 0,0% | não |
| AVANÇAR | 52,8% | — | 16,7% | 100,0% | 0,0% | 50,0% | 100,0% | não |
| ENERGIA | 50,0% | 0,0% | 0,0% | 100,0% | 100,0% | — | 50,0% | não |
| RELIGAR | 10,0% | 0,0% | 16,7% | 16,7% | 0,0% | — | 16,7% | não |

As letras A a F são as pessoas; o traço indica quem não gravou aquele sinal.

## Expressões prontas: a regra, escrita antes do treino

O conjunto também tem pastas com mais de uma palavra. Em 23/12/2026, antes de treinar com elas, ficou decidido o que entra no teste e quando o modelo do site muda.

**Entram no teste** 22 expressões, escolhidas só pelo nome e pela duração:

- até três palavras, com metade das gravações durando até 2 s, e completas sozinhas ("desejo do mês de" fica de fora);
- quando várias só trocam um nome (luz e energia; dia 1, 10, 15 e 30; e-mail e WhatsApp) nenhuma entra, e das várias formas de "não quero" entra a mais curta;
- cada pessoa precisa ser confirmada pelo formato do rosto em pelo menos metade das suas gravações. Por isso "sim, está certo" saiu. Nas 23 pastas, 672 de 690 gravações batem com a tabela.

O nome é a frase em português dada pelo conjunto, e não uma transcrição de cada sinal. São expressões inteiras decoradas, como os outros sinais: **isso não é traduzir frases.**

**Nada mais muda:** a rede, o treino, o corte de 80% e 50% e a escolha do limiar são os mesmos dos 28 sinais. É uma avaliação só, sem ajuste depois.

**O modelo novo só substitui o atual se**, na medida que refaz a escolha sem ver a pessoa testada:

- escrever errado em até 1% das gravações;
- aceitar até 12% dos sinais que não conhece;
- acertar pelo menos 74,9% (o atual acerta 76,9%);
- mantiver pelo menos 25 dos 28 sinais atuais.

### O resultado: não entrou

Treinado uma vez, em 23/12/2026, com 2.015 gravações e 66 sinais e expressões:

| Na medida que escolhe sem ver a pessoa testada | Atual (28 sinais) | Com as expressões | Exigido |
|---|---|---|---|
| escrito certo | 76,9% | **69,4%** | pelo menos 74,9% |
| escrito errado | 0,1% | 0,7% | até 1% |
| sinais desconhecidos aceitos | 9,4% | 5,0% | até 12% |
| sinais atuais que continuam | 28 | **21** | pelo menos 25 |

O modelo novo teria 37 sinais, mas acerta menos em cada tentativa e perde sete dos atuais (cadastrar, cômodo, instável, menos, pago, página e urgência). Falhou em duas condições, então **o site continua com os 28 sinais**. Nada foi ajustado depois de ver o número.

## Os dados

O [LIBRAS-EQT-UECE](https://doi.org/10.5281/zenodo.21398895), da Universidade Estadual do Ceará, tem 178 pastas de sinais e frases de atendimento ao público, cada uma com 6 gravações de 5 pessoas. Só foi baixado o arquivo de pontos, o `Landmarks.zip` (773,6 MB). A licença é a **CC BY-NC 4.0**: uso não comercial, com crédito. Ela vale também para o que saiu do conjunto e está no site: a rede dos sinais e os exemplos animados.

São 45 pastas com uma palavra só. Duas têm o mesmo sinal, OSCILAR, então são 44 sinais e 1.355 gravações.

**Quem é quem.** As pastas se chamam "INFORMANTE 1" a "INFORMANTE 5", mas o número recomeça a cada sessão de gravação: o 1 de uma sessão é outra pessoa na seguinte. Separar treino e teste por esse número misturaria a mesma pessoa nos dois lados. A tabela em `treino/conjunto_uece.py` desfaz a confusão: ao todo são **seis pessoas**, e em 25 sinais as pastas ainda trocam no meio. Ela foi montada pelos números dos arquivos e conferida pelo formato do rosto: em cada uma das cinco sessões, de 98,1% a 99,6% das gravações se parecem com a pessoa que a tabela indica. As letras A a F não identificam ninguém.

O MINDS-Libras tem 12 pessoas e licença livre, mas são 20 sinais em cerca de 60 GB de vídeo, e ficou de fora.

## Como funciona

1. **Achar o sinal** (`app/src/vocabulario/separador.ts`). O sinal termina quando as mãos ficam paradas por 0,7 s. Nas gravações, 98,5% não têm pausa interna maior que isso.
2. **Recortar** (`treino/trecho_de_sinal.py` e `trecho.ts`). A subida e a descida das mãos saem, porque dependem de onde elas descansam. O resto vira 32 passos no tempo, com o tamanho medido em palmas da mão. A mão que não se mexe é ignorada. Esquerda e direita são as da pessoa, no conjunto e no site: conferido em 445 gravações, em 99,5% dos casos o pulso está junto do braço do mesmo lado. Um teste compara as duas linguagens.
3. **Reconhecer.** Uma rede pequena (353 KB), com três camadas de convolução no tempo, recebe as duas mãos e devolve uma probabilidade por sinal.
4. **Recusar.** A classe "outro" aprendeu com metade dos sinais reprovados; a outra metade a rede nunca viu, e serve para medir os enganos. O limiar é o menor que aceita no máximo 10% deles: 0,8.

O rosto e o tronco não entram. Com os ombros, o acerto foi quase igual (76,4% contra 76,2%), e o site teria de baixar outro detector.

## Como foi avaliado

- **Uma pessoa fica de fora por vez**, inclusive na escolha dos sinais e do limiar. São 64 treinos, cerca de 10 minutos sem placa de vídeo.
- **Controle contra atalhos.** Uma rede que só vê a duração, a posição e o tamanho das mãos acerta 15,2%, e o acaso, 2,3%. O resto vem do movimento e da forma das mãos.
- **Um ajuste feito depois do primeiro resultado.** A primeira medida, sem tirar a subida e a descida das mãos, deu 76,2% nos 44 sinais; com o recorte, 84,6% nesse teste e 84,3% no treino final, o da tabela. Como a ideia veio depois de ver o número, parte do ganho pode ser sorte. Depois disso nada mais foi ajustado.

## Repetir

Com o `Landmarks.zip` em `dados/publico/uece/`, dentro de `treino/`:

```powershell
.venv\Scripts\python treinar_sinais.py
```

```powershell
.venv\Scripts\python exemplos_de_sinais.py --gravacoes "C:\uma\pasta\vazia"
```

E, dentro de `app/`, para passar as gravações pelo código do site:

```powershell
node scripts/medir-sinais.mjs "C:\uma\pasta\vazia"
```

## Próximos passos

1. Pedir a uma pessoa surda ou fluente que teste e revise os sinais.
2. Contar os acertos com a webcam e com pessoas diferentes.
3. Só depois, pensar em mais sinais: os reprovados precisam de mais pessoas gravadas.
