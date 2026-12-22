# Decisões

## Letras da versão 1

Um artigo da revista Gradus (UFRGS), v. 9, n. 1, 2024, descreve o alfabeto manual da Libras com 27 letras, das quais sete têm movimento: Ç, H, J, K, X, Y e Z.
Fonte: <https://www.ufrgs.br/gradusjournal/wp-content/uploads/2024/12/06-souza-et-al-gradus-v9-n1-2024.pdf>

Há divergência entre materiais: o [libras.se](https://libras.se/assets/materiais/alfabeto-em-libras-colorido.pdf) marca H, J, K, X, Z e Ç, sem o Y. Seguimos o artigo acadêmico e deixamos o Y para a fase 2.

## Pontos da mão em vez de imagem

A rede recebe os 21 pontos, não os pixels. Assim ela fica pequena, tende a precisar de menos dados e nenhuma foto precisa ser guardada.

## Normalização

- Corrigir a proporção da imagem antes de medir a escala, porque o MediaPipe normaliza `x` pela largura e `y` pela altura.
- Não corrigir a rotação: a orientação da mão ajuda a diferenciar letras.

## Métricas do MediaPipe

O pacote `@mediapipe/tasks-vision` 1.5.0 contém o endereço `odml.pa.googleapis.com/v1/log`. Relatos de outros desenvolvedores indicam envio de dados de uso e desempenho, sem imagem nem pontos.

Plano para a etapa 1: servir o WASM e o modelo `.task` pelo próprio app, bloquear conexões externas com Content Security Policy (`connect-src`) e confirmar na aba Network que nada sai. **Ainda não testado.**

## Voz

Algumas vozes da Web Speech API são processadas em servidor. O app vai usar só vozes locais (`localService`) em pt-BR.
