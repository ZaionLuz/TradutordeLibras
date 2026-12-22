# Coleta de amostras

## Como coletar

1. Rode o app (veja [app/README.md](../app/README.md)) e abra a tela **Coletar amostras**.
2. Escolha o número da pessoa. O código vira `P01`, `P02`… Não use nomes. A mesma pessoa usa sempre o mesmo número, e cada pessoa tem o seu: o treino separa treino e teste por esse código.
3. A pessoa lê o consentimento e marca a caixa.
4. Ligue a câmera, escolha a letra e clique em **Gravar**. Há 3 segundos para posicionar a mão.
5. Cada gravação guarda até 30 amostras, cerca de 10 por segundo, só enquanto há mão na imagem.
6. Faça pelo menos 2 gravações de cada letra, variando a posição da mão. Cada pessoa grava **todas** as letras e o "nenhum": se dividirem o alfabeto entre si, cada letra fica com uma pessoa só, não dá para avaliar, e o modelo pode aprender a reconhecer a pessoa em vez da letra.
7. Clique em **Exportar JSON** e mova o arquivo para `dados/amostras/`.
8. Para a próxima pessoa, clique em **Nova pessoa**.

Enquanto não forem exportadas, as amostras ficam só na página: recarregar ou fechar apaga tudo (o navegador avisa antes).

### "Nenhum sinal"

Mão visível sem fazer letra: relaxada, aberta ou passando de uma letra para outra. Não use Ç nem J, que se parecem com C e I.

Quando não há mão na imagem não existem pontos, e o app trata esse caso sem precisar do modelo.

## Consentimento (versão 1)

O texto aparece na tela de coleta. Menores de 18 anos precisam da autorização de um responsável. Se alguém pedir para apagar os dados depois da exportação, apague os arquivos com o código dessa pessoa.

Guarde a relação entre códigos e pessoas, se precisar dela, **fora** do projeto.

## Formato do arquivo (versão 1)

Um arquivo por pessoa: `amostras_P01_2026-12-21.json`.

```json
{
  "formato": 1,
  "pessoa": "P01",
  "mediapipe": "1.5.0",
  "consentimento": 1,
  "exportadoEm": "2026-12-21",
  "amostras": [
    {
      "letra": "A",
      "gravacao": "1f3a9c2e",
      "tempoMs": 0,
      "largura": 640,
      "altura": 480,
      "mao": "direita",
      "confiancaDaMao": 0.97,
      "pontos": [[0.51, 0.62, 0.0]],
      "pontosMundo": [[0.01, 0.05, 0.02]]
    }
  ]
}
```

No arquivo real, `pontos` e `pontosMundo` têm 21 itens cada.

| Campo | Significado |
|---|---|
| `letra` | Uma das 20 letras, ou `nenhum` |
| `gravacao` | Identifica a gravação. Amostras da mesma gravação são quase iguais |
| `pontos` | `x` e `y` de 0 a 1 (fração da largura e da altura), `z` é a profundidade |
| `pontosMundo` | Os mesmos pontos em metros, com origem no centro da mão |
| `mao` | Mão da pessoa: `direita` ou `esquerda` |

Os pontos são guardados **sem normalizar**, para que a normalização possa mudar sem coletar tudo de novo.

Se você exportar duas vezes sem recarregar a página, o segundo arquivo repete as gravações do primeiro. O treino ignora as repetidas pelo campo `gravacao`, mas uma gravação apagada depois da primeira exportação continua no arquivo antigo: guarde só o último.
