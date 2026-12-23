# Decisões

## Letras do alfabeto

Um artigo da revista Gradus (UFRGS), v. 9, n. 1, 2024, descreve o alfabeto manual da Libras com 27 letras, das quais sete têm movimento: Ç, H, J, K, X, Y e Z.
Fonte: <https://www.ufrgs.br/gradusjournal/wp-content/uploads/2024/12/06-souza-et-al-gradus-v9-n1-2024.pdf>

Há divergência entre materiais: o [libras.se](https://libras.se/assets/materiais/alfabeto-em-libras-colorido.pdf) marca H, J, K, X, Z e Ç, sem o Y. A primeira versão, com o modelo treinado, ficou sem as sete.

Hoje o app lê as 27, de três jeitos:

| Quem lê | Letras | O que foi medido |
|---|---|---|
| O modelo | A B C D E I L O R S U V W | O acerto em fotos de mãos reais ([resultados](resultados-provisorios.md)) |
| Regras sobre a mão parada | F G M N P Q T X Y | Só quantas vezes elas se intrometem nas outras letras |
| Regras sobre o movimento | Ç H J K Z | O acerto com movimentos simulados |

O X e o Y são lidos parados, porque a mão deles já é diferente de todas as outras.

Os sinais inteiros têm outra rede e outra tela: veja [sinais.md](sinais.md).

## Pontos da mão em vez de imagem

A rede recebe os 21 pontos, não os pixels. Assim ela fica pequena, tende a precisar de menos dados e nenhuma foto precisa ser guardada.

## Normalização

Os 21 pontos viram 63 números, nesta ordem (`app/src/modelo/normalizar.ts` e `treino/normalizar.py`):

1. Subtrair o pulso (ponto 0): a posição da mão na tela deixa de importar.
2. Passar para pixels: `x · largura`, `y · altura`, `z · largura`. O MediaPipe divide `x` pela largura e `y` pela altura, e o `z` usa mais ou menos a mesma escala do `x`, segundo o comentário em `vision.d.ts` do pacote.
3. Se for a mão esquerda, inverter o sinal de `x` (espelhar).
4. Dividir pela escala da mão: a distância do pulso à base do dedo médio (ponto 9). Se for zero, divide por 1.

A rotação não é corrigida: a orientação da mão ajuda a diferenciar letras. Para o modelo aceitar a mão um pouco inclinada, o treino gira as amostras (abaixo).

Os casos de `fixtures/normalizacao.json` rodam nas duas linguagens, e um teste em Python ainda compara as duas em mãos sorteadas. Se a conta mudar, aumente `VERSAO_DA_NORMALIZACAO` nos dois arquivos e nos casos: um modelo treinado só vale para a mesma versão.

## Letras lidas por regras

O conjunto público não tem fotos válidas de F G M N P Q T X Y. A primeira tentativa foi montar mãos de treino trocando dedos entre mãos reais. Para testar, uma letra que tem fotos foi treinada só com mãos montadas e medida nas fotos dela. O critério, fixado antes, era uma média de 80% em I, V, U e W. O resultado foi I 98,7%, W 91,6%, V 56,3% e U 0%, média de 62%: reprovado. A montagem funciona quando muda um dedo inteiro e falha quando a diferença é fina, como entre U e R.

Por isso essas letras saem de regras de geometria (`app/src/modelo/formas.ts`): quais dedos estão esticados, onde está o polegar e para onde a mão aponta. As regras só valem para letras que o modelo não aprendeu. As formas seguem o [quadro do libras.com.br](https://www.libras.com.br/ct__images/artigos/alfabeto-manual/_v/alfabeto-manual/alfabeto-manual-800x1155.webp).

- **Medido:** em 3.646 mãos reais das 13 letras do modelo, as regras tomariam 16 por engano (0,44%). Para repetir: `node scripts/medir-formas.mjs`, em `app/`.
- **Não medido:** o acerto das letras novas, porque não há mãos reais fazendo-as. O app avisa isso no guia.

## Letras com movimento

(`app/src/movimento/movimento.ts`)

H e K têm a mesma mão, e Ç, J e Z têm a de C, I e do indicador esticado: só o movimento as separa. O desenho de cada movimento segue as setas do mesmo quadro. Não achamos vídeos públicos dessas letras com licença clara, então elas também saem de regras.

1. A mão de partida fica parada por 0,15 s. Eram 0,25 s, mas o detector leva até 0,3 s para achar a mão que chega, e quem começava logo não era lido. Dali o app guarda o lugar e o tamanho dela.
2. Ela sai do lugar (mais de um quarto do tamanho da mão) e para de novo por 0,15 s.
3. Só então o caminho inteiro é lido, de uma vez. O Ç é a exceção: é um tremor, então o app conta quatro mudanças de sentido em 1,5 s.

| Letra | Começa com | O caminho |
|---|---|---|
| Ç | a mão do C | vai e volta depressa |
| H | indicador e médio esticados, com o polegar entre eles | o punho gira |
| J | a mão do I | desce e vira para um dos lados |
| K | a mesma do H | sobe, sem girar |
| Z | o indicador esticado | três traços, com o último abaixo do primeiro |

- **Espelhado também vale** no J e no Z: a tela é um espelho, e quem copia o desenho pode trocar o lado.
- **O que o app segue em cada mão** foi escolhido com o detector real. No Z é a junta do indicador, e não a ponta: com a mão depressa a imagem borra e o detector encurta o dedo. No Ç é a ponta do polegar: no C os outros dedos ficam meio escondidos, e o detector os põe num lugar diferente a cada quadro. Com a média da mão, 4 de 118 mãos de C paradas viravam Ç; com o polegar, nenhuma.
- **A letra da mão de partida sai do texto** se tiver entrado enquanto a mão esperava: quem segura o I antes de fazer o J quer só o J. Por isso, em "beijo", é preciso desfazer o sinal entre o I e o J, e o guia avisa. No Z, o L só é trocado se a mão de partida era a do L, para "Elza" sair certo.
- **Abaixar a mão não é letra:** o caminho só conta se ela parar de novo na imagem.

Para medir com movimentos simulados: `node scripts/medir-movimento.mjs`, em `app/`. Os números, e o que eles não provam, estão em [resultados](resultados-provisorios.md#letras-com-movimento).

## Dados

As amostras são coletadas pelo próprio app ([coleta.md](coleta.md)). Enquanto não há nenhuma, um conjunto público pode gerar um modelo provisório: o arquivo de pontos declara a fonte e a licença no lugar de pessoa e consentimento. Os conjuntos pesquisados, com as licenças e os passos, estão em [datasets.md](datasets.md).

## Treino e avaliação

- Rede pequena: 63 números → 128 → 64 → uma saída por classe, com ReLU e dropout de 20%. O softmax vai dentro do arquivo ONNX.
- Épocas (100), taxa de aprendizado (0,001) e limiar de confiança (0,8) são fixos, escolhidos antes de ver qualquer resultado. Sem parada antecipada não é preciso separar um conjunto de validação, e nada é ajustado olhando o teste.
- A cada época, cada mão é girada ao acaso em torno do pulso, até 30° para cada lado. O valor foi escolhido antes de ver o resultado, como uma inclinação confortável do pulso. O relatório mostra o acerto com as mãos de teste em quatro inclinações.
- **Com 2 pessoas ou mais**, uma fica de fora por vez: o modelo aprende com as outras e é testado nela. Com exatamente 2, cada modelo aprende com uma pessoa só, então espere números baixos.
- **Com 1 pessoa**, uma gravação de cada letra fica de fora por vez. Nunca se separa por amostra, porque as de uma mesma gravação são quase iguais. Isso não mede se funciona com outras pessoas, e o relatório avisa.
- **Com um conjunto público**, que não diz quem aparece nas fotos, as fotos de cada letra são divididas em 5 blocos seguidos, e um bloco de cada letra fica de fora por vez. O relatório diz "Pessoas: não informado", e o modelo leva um aviso que aparece na tela do app.
- No conjunto público, as fotos em que o detector trocou o lado da mão foram mantidas: o app usa o mesmo detector (em modo de vídeo) e a mesma conta, então pode errar do mesmo jeito.
- Uma letra sem como testar aparece como "não avaliável" e fica fora da média.
- O modelo exportado é treinado com todas as amostras; os números do relatório vêm dos modelos de teste.
- ONNX com opset 20 e entrada fixa `[1, 63]`: uma mão por vez.
- A rede dos sinais tem regras próprias, em [sinais.md](sinais.md#como-foi-avaliado).

## Modelo no navegador

- `onnxruntime-web` 1.31.1, só a parte em WebAssembly, com **uma thread**: várias exigiriam cabeçalhos especiais no servidor, e a rede é pequena.
- O WebAssembly (cerca de 15 MB) é servido pelo próprio app, porque a CSP bloqueia CDN.
- O modelo, o onnxruntime e o detector só são baixados quando a câmera é ligada. Na versão de build, com compressão, abrir a página baixa 0,12 MB, e ligar a câmera pela primeira vez, mais 13,7 MB (medido em 22/12/2026). Se o download falhar, ligar a câmera de novo tenta outra vez.
- O app recusa um modelo feito com outra normalização, outra versão do MediaPipe, classes desconhecidas ou limiar inválido, e roda o modelo uma vez ao carregar.
- A letra só aparece com confiança igual ou maior que o limiar. Abaixo disso, a tela diz "Não reconhecido", sem mostrar o palpite.
- Uma conta por vez: o quadro que chega durante a conta é descartado, e um resultado que chega depois de a mão sumir é ignorado.

**Limitação:** a confiança é a saída da rede, não a chance de acertar. Uma pose que ela nunca viu pode receber confiança alta.

**Testado em 22/12/2026** com um modelo treinado só com pontos inventados, descartado em seguida (não mede reconhecimento): no modo de desenvolvimento, o navegador deu as mesmas probabilidades do Python até a sexta casa; a versão de build carregou o modelo e não atendeu nenhum pedido externo.

## Publicação

O site fica no GitHub Pages, no ramo `gh-pages`. Para atualizar, rode `npm run publicar` dentro de `app/`.

- A versão é gerada neste computador, e não no GitHub Actions, porque o modelo treinado fica fora do git: o Actions publicaria um site que não reconhece nada. O comando para se faltar o modelo ou se houver mudanças sem commit.
- Os endereços dos arquivos são relativos, então a mesma pasta funciona na raiz e em `/TradutordeLibras/`.
- Do MediaPipe vai só a variante que o app usa. As outras somavam 50 MB.
- O GitHub Pages não deixa configurar cabeçalhos, por isso a CSP vai numa `<meta>` da página.
- A imagem da câmera continua só no navegador. Como em qualquer site, a hospedagem vê o acesso: o GitHub [registra o endereço IP](https://docs.github.com/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) de quem visita.

## Métricas do MediaPipe

O pacote `@mediapipe/tasks-vision` 1.5.0 tenta enviar métricas para `odml.pa.googleapis.com/v1/log` e não tem opção para desligar isso. Relatos de outros desenvolvedores indicam dados de uso e desempenho, sem imagem nem pontos; não inspecionamos o conteúdo.

A versão 0.10.35 não contém esse endereço. Escolhemos ficar na 1.5.0, a mais nova, e bloquear o envio:

- o WebAssembly e o modelo `.task` são servidos pelo próprio app;
- uma Content Security Policy com `connect-src 'self'` impede conexões externas (`app/csp.ts`).

**Testado em 21/12/2026**, na versão de build, com uma imagem falsa no lugar da webcam: cerca de 68 segundos depois de o detector ser criado, o envio foi tentado e o navegador bloqueou. Os pedidos atendidos foram só para o próprio app.

Efeito esperado: aparecem dois erros de CSP no console do navegador. Eles são o bloqueio funcionando.

Se atualizar o MediaPipe, repita o teste: deixe a câmera ligada por mais de um minuto e confira o console e a aba Network.

## Lado da mão

A documentação diz que o lado informado (direita ou esquerda) é o da pessoa quando o detector recebe a imagem **sem** espelhar. O app espelha só a exibição.

**Confirmado em 21/12/2026** em teste manual com a webcam: os pontos acompanham os dedos e o lado de cada mão aparece certo. A normalização depende disso, porque espelha a mão esquerda.

## Montar palavras

(`app/src/texto/montagem.ts`)

- A letra entra depois de **1 segundo** sendo reconhecida. Falhas de menos de 0,3 s não zeram a contagem.
- Para repetir uma letra (como o RR de "carro"), é preciso desfazer o sinal por 0,3 s.
- Uma letra com movimento entra assim que o movimento termina, sem esperar 1 segundo.
- Cada leitura vale no máximo 0,25 s: uma página travada não escreve sozinha. Com poucos quadros, a letra demora mais: a cerca de 1 por segundo (painel do navegador oculto, 22/12/2026), levou de 4,5 a 6 s; no Edge, a 39 a 50, cerca de 1,1 s.
- "Nenhum sinal" e "não reconhecido" nunca entram. Desligar a câmera mantém o texto.

## Voz

Algumas vozes da Web Speech API são processadas em servidor, e a CSP do app não alcança esse envio. Por isso o app usa só vozes locais (`localService`) em pt-BR; sem nenhuma, o botão fica desativado e a tela explica. O texto vai em minúsculas, para não ser soletrado.

Em 22/12/2026, no Edge deste computador, as duas vozes locais (Microsoft Daniel e Maria) começaram e terminaram a fala num teste com volume zero: o som em si ninguém ouviu. No Opera GX, a voz Daniel também terminou a fala com volume zero. Num navegador baseado em Electron, o motor respondia que terminou sem ter começado; nesse caso o app não avisa.

## Visual e acessibilidade

- A mão é o centro do visual: a abertura escreve LIBRAS com seis sinais, e o texto mostra a mão de cada letra.
- As mãos foram desenhadas para este projeto (`app/src/sinais/`). Não são fotos nem amostras de ninguém. Cada sinal é uma lista dos mesmos 21 pontos do detector, e o programa traça a mão em volta deles.
- Os 27 desenhos foram comparados com a tabela de <https://www.libras.com.br/alfabeto-manual>, e as configurações de mão são as mesmas. Nenhuma pessoa surda ou fluente em Libras revisou os desenhos nem os textos de como fazer.
- Os desenhos das 13 letras do modelo foram conferidos com ele, que leu todos como a letra certa, com 90% ou mais. É só uma conferência: o desenho tem x e y, e a profundidade usada na conta foi aproximada.
- O guia mostra a mão como num espelho, igual à imagem da câmera, e pode ser trocado para a mão esquerda.
- Em uso, a câmera, a letra e o texto cabem juntos na tela, para ninguém precisar rolar a página enquanto faz o sinal. O guia fica ao lado da câmera; no celular, abaixo do texto.
- Vinho `#53003A` no fundo e carmim `#610019` na faixa do texto. O âmbar aparece só no que o app está lendo (pontos e progresso), no foco do teclado e no botão principal.
- Letras em Atkinson Hyperlegible Next, do Braille Institute (licença OFL), feita para não confundir letras parecidas, como I e L. É servida pelo próprio app, porque a CSP bloqueia CDN.
- As animações (os pontos que acendem na abertura e a troca de tela) não rodam para quem as desligou no sistema.
- O menor contraste de texto medido foi de 8,4 para 1, em 22/12/2026; a recomendação WCAG AA é 4,5. No alto contraste do Windows, as mãos usam as cores do sistema.
- Tudo funciona pelo teclado, e nada depende só de som ou só de cor.
- Botões que se desativam ao serem usados (Espaço, Apagar, Gravar) usam `aria-disabled` em vez de `disabled`, que jogaria o foco do teclado para fora deles.
- No modo Sinais, cada exemplo é uma gravação do conjunto, só com pontos, sem rosto. Ele toca uma vez, e só quando a pessoa pede se ela desligou as animações no sistema.
- A leitura muda o tempo todo, então o leitor de tela não a anuncia: anuncia o texto escrito.
