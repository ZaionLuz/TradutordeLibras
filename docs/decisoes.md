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

## Voz

Algumas vozes da Web Speech API são processadas em servidor. O app vai usar só vozes locais (`localService`) em pt-BR.
