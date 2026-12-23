# Datasets públicos de Libras

Pesquisa de 22 e 23/12/2026. As licenças abaixo são o que cada página declara; não é uma análise jurídica. Só foi baixado, com autorização, o conjunto do alfabeto do Mendeley, pela cópia que os autores publicam no GitHub.

## Recomendação

Coletar as próprias amostras continua sendo o melhor caminho. Enquanto não há nenhuma, o conjunto do Mendeley gerou um modelo **provisório**, que mostra o caminho inteiro funcionando ([resultados](resultados-provisorios.md)). Sobre os dois do alfabeto:

- são de **imagens**, e o nosso modelo usa os pontos da mão (é preciso passar o MediaPipe em cada imagem);
- as páginas não informam **quem** aparece em cada imagem, então não dá para testar por pessoa com eles;
- o maior tem um conflito de licença (abaixo).

## Alfabeto manual

| Dataset | Licença declarada | Conteúdo | Pessoas identificadas |
|---|---|---|---|
| [Brazilian Sign Language Alphabet](https://data.mendeley.com/datasets/k4gs3bmx5k) (Mendeley Data, UNIVALI, versão 5, 2020) | CC BY 4.0 (nos metadados da página) | 4.411 imagens de 15 letras: A B C D E I L M N O R S U V W; 114 MB | não informado |
| [Alfabeto em libras](https://universe.roboflow.com/elainesilva/alfabeto-em-libras-qrvnw) (Roboflow, ElaineSilva, 2023) | CC BY 4.0 | Imagens com a mão marcada, das "letras que não apresentam movimento"; a página cita 1,7 mil imagens, e a versão 1 do conjunto, 438 | não informado |

**Conflito de licença no Mendeley.** As imagens vêm do [ASL Alphabet](https://www.kaggle.com/datasets/grassknoted/asl-alphabet), do Kaggle, que é do alfabeto americano; os autores usaram 15 sinais que, segundo eles, são iguais na Libras. A página do Kaggle declara **GPL 2**, e a do Mendeley, CC BY 4.0.

**Cópia no Roboflow.** O projeto de [MagnusLIBRAS](https://universe.roboflow.com/magnuslibras/alfabeto-em-libras-qrvnw-jdhm0) (2026), também CC BY 4.0, tem a mesma descrição e o mesmo número de imagens do de ElaineSilva e parece ser uma cópia.

## Sinais

Só o `Landmarks.zip` do LIBRAS-EQT-UECE foi baixado, com autorização, em 23/12/2026. Como ele foi usado está em [sinais.md](sinais.md).

| Dataset | Licença declarada | Conteúdo | Pessoas |
|---|---|---|---|
| [LIBRAS-EQT-UECE](https://zenodo.org/records/21398895) | **CC BY-NC 4.0** (não comercial) na versão mais nova e no [artigo](https://ieeexplore.ieee.org/document/11614423); a [versão anterior](https://zenodo.org/records/20497363), com o mesmo arquivo de pontos, dizia CC BY 4.0. Vale a mais restrita | 178 pastas de sinais e frases, 6 repetições; 45 pastas têm uma palavra só; os pontos já extraídos somam 773,6 MB | 5 por sinal, 6 ao todo |
| [MINDS-Libras](https://zenodo.org/records/2667329) | CC BY 4.0 | 20 sinais, em vídeo (cerca de 60 GB) | 12 |

O [SignEdu-LIBRAS](https://www.libras.com.br/v5__app/open-archives/view.php?id=6027) também é de sinais; a licença não foi conferida. No V-LIBRASIL, as fontes divergem sobre a licença.

### Para passar dos sinais atuais

Segunda busca, em 23/12/2026. Nada disto foi baixado.

| Dataset | Licença declarada | Conteúdo | Serve? |
|---|---|---|---|
| [Libras Healthcare Corpus](https://mozilladatacollective.com/datasets/cmq16k8qa01bvnr07i2x92yry) | CC BY-NC-SA 4.0 | 44 pessoas, 24,6 horas de vídeo sobre saúde, mais de 8.000 trechos anotados (40,3 GB) | É o melhor candidato: tem muito mais gente. O rótulo é o sinal que foi pedido, nem sempre o que a pessoa fez, então cada trecho precisa de conferência. O vídeo precisa passar pelo detector |
| [Libras livre](https://huggingface.co/datasets/PM-Monte/libras-livre-sinais) | GPL-3.0 | 23.360 sinais do VLibras, animados num boneco 3D (1,45 GB) | Não para treinar: cada sinal tem uma execução só, e de um boneco. Pode servir de referência para desenhos |

Os pontos do MINDS-Libras já extraídos, que apareciam no Kaggle, não abriram: a página respondeu que não existe.

## Modelo provisório com o conjunto do Mendeley

### De onde vieram as fotos

O download automático do Mendeley esbarra numa verificação contra robôs, então as fotos vieram do [repositório dos autores no GitHub](https://github.com/biankatpas/Brazilian-Sign-Language-Alphabet-Dataset), no commit `71fe728` (com arquivo de licença MIT). As 4.411 fotos são idênticas, byte a byte (sha256), às 4.411 que o Mendeley lista na pasta `Preview Images`, com uma subpasta por letra.

Para repetir, baixe o zip do GitHub (cerca de 62 MB) ou o da [página do Mendeley](https://data.mendeley.com/datasets/k4gs3bmx5k/5), pelo navegador, e descompacte **fora do repositório**. O que interessa é a pasta que tem uma subpasta por letra (`A`, `B`, …).

### Letras

Entram 13: A B C D E I L O R S U V W. A conferência foi por amostra: 10 fotos de cada letra contra o [alfabeto manual do libras.com.br](https://www.libras.com.br/ct__images/artigos/alfabeto-manual/_v/alfabeto-manual/alfabeto-manual-800x1155.webp).

**M e N ficam de fora.** Nas fotos os dedos apontam para baixo, mas o pulso está embaixo, como numa mão em pé, e o desenho do alfabeto mostra a mão pendurada no pulso. A normalização não corrige a rotação, então o modelo aprenderia outra entrada. Além disso, o detector achou a mão em só 42 das 197 fotos de M e em 16 das 156 de N.

### Tirar os pontos

Dentro de `app/`, com o caminho da pasta das letras:

```powershell
node scripts/extrair-pontos.mjs "C:\caminho\das\letras"
```

Abra <http://localhost:5174/extrair>. A página passa cada foto pelo detector do app, em modo de foto, e o script encerra sozinho. Só os pontos vão para `dados/publico/`, que o git ignora. O arquivo declara a fonte e as licenças no lugar de pessoa e consentimento, porque quem aparece nas fotos não consentiu nesta coleta.

Em 22/12/2026 o detector achou a mão em 3.646 das 4.058 fotos. As letras que mais perderam foram O (achou 64 de 150) e S (98 de 151).

Algumas fotos saem como mão esquerda (61 no C, o caso maior). Em quase todas (123 de 134), desfazer o espelhamento faz os pontos voltarem a parecer com a letra, sinal de que o detector errou o lado. Elas ficaram como estão: o app usa o mesmo detector (em modo de vídeo) e a mesma conta, então pode errar do mesmo jeito na webcam.

### Treinar

Dentro de `treino/`:

```powershell
.venv\Scripts\python treinar.py --amostras ../dados/publico
```

### O que o número não diz

- Fotos de números seguidos quase não diferem (mediana de 2,5 a 4 níveis de cinza, de 0 a 255, contra 8 a 55 entre fotos sorteadas), ou seja, vêm de sequências. As fotos de cada letra são divididas em 5 blocos seguidos, para as quase iguais ficarem juntas, mas o modelo ainda é testado em trechos das mesmas sequências em que treinou. A acurácia é **otimista** e não diz como ele se sai com a sua mão.
- Não há a classe "nenhum sinal": uma mão parada, ou uma letra que ele não aprendeu, pode sair como uma das 13. No teste no app, uma foto de M e uma de N saíram como E, com 97% e 98% de confiança.

## Antes de usar qualquer um

Baixar só com autorização e citar os autores (a CC BY exige). Para o do Mendeley: Passos, Bianka Tallita; Fernandes, Anita M. R.; Comunello, Eros (2020), "Brazilian Sign Language Alphabet", Mendeley Data, v5, <https://doi.org/10.17632/k4gs3bmx5k.5>.

Por causa do conflito de licença, as fotos e os pontos ficam só no computador. O modelo treinado com eles foi publicado junto com o site (ramo `gh-pages`), com crédito aos autores das fotos. O ramo principal não o inclui: quem baixa o código precisa gerar o seu.
