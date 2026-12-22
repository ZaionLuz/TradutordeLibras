# Datasets públicos de Libras

Pesquisa de 22/12/2026. As licenças abaixo são o que cada página declara; não é uma análise jurídica. **Até aqui nenhum arquivo de dataset foi baixado.**

## Recomendação

Coletar as próprias amostras continua sendo o melhor caminho. Enquanto não há nenhuma, o conjunto do Mendeley pode gerar um modelo **provisório**, que mostra o caminho inteiro funcionando. Sobre os dois do alfabeto:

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

## Outros, que não são do alfabeto

[MINDS-Libras](https://zenodo.org/records/2667329), [LIBRAS-EQT-UECE](https://zenodo.org/records/20497363) e [SignEdu-LIBRAS](https://www.libras.com.br/v5__app/open-archives/view.php?id=6027) são de sinais e números, não do alfabeto, e ficam fora da versão 1. As licenças deles não foram conferidas.

## Modelo provisório com o conjunto do Mendeley

### Letras

Entram 13: A B C D E I L O R S U V W. **M e N ficam de fora**: as fotos são do alfabeto americano, que faz as duas de punho fechado, e na Libras elas são feitas com três e dois dedos apontando para baixo ([alfabeto manual no libras.com.br](https://www.libras.com.br/ct__images/artigos/alfabeto-manual/_v/alfabeto-manual/alfabeto-manual-800x1155.webp)). As outras 13 ainda precisam ser conferidas foto a foto depois do download.

### 1. Baixar

Na [página do Mendeley](https://data.mendeley.com/datasets/k4gs3bmx5k/5), o arquivo é `Brazilian-Sign-Language-Alphabet-Dataset.zip` (cerca de 60 MB). Baixe pelo navegador: o download automático esbarra numa verificação contra robôs. Os autores têm um [repositório no GitHub](https://github.com/biankatpas/Brazilian-Sign-Language-Alphabet-Dataset) com o mesmo número de imagens (4.411) nas mesmas 15 letras e um arquivo de licença MIT.

Descompacte **fora do repositório**. O que interessa é a pasta que tem uma subpasta por letra (`A`, `B`, …).

### 2. Tirar os pontos

Dentro de `app/`, com o caminho dessa pasta:

```powershell
node scripts/extrair-pontos.mjs "C:\caminho\das\letras"
```

Abra <http://localhost:5174/extrair>. A página passa cada foto pelo mesmo detector do app, e o script encerra sozinho. Só os pontos vão para `dados/publico/`, que o git ignora.

O arquivo declara a fonte e a licença no lugar de pessoa e consentimento, porque quem aparece nas fotos não consentiu nesta coleta.

A extração foi testada só com imagens em branco; ainda não rodou com as fotos de verdade.

### 3. Treinar

Dentro de `treino/`:

```powershell
.venv\Scripts\python treinar.py --amostras ../dados/publico
```

### O que o número não vai dizer

- As fotos de cada letra, na ordem da numeração, são divididas em 5 blocos seguidos. Isso diminui a chance de fotos quase iguais ficarem uma no treino e outra no teste, mas não a elimina: nas bordas dos blocos elas se separam, e ainda falta conferir se a numeração segue a ordem em que foram tiradas.
- Treino e teste vêm do **mesmo conjunto**: a acurácia não diz como o modelo se sai com a sua mão.
- Não há a classe "nenhum sinal": uma mão parada, ou uma letra que ele não aprendeu, pode sair como uma das 13.

## Antes de usar qualquer um

Baixar só com autorização e citar os autores (a CC BY exige). Para o do Mendeley: Passos, Bianka Tallita; Fernandes, Anita M. R.; Comunello, Eros (2020), "Brazilian Sign Language Alphabet", Mendeley Data, v5, <https://doi.org/10.17632/k4gs3bmx5k.5>.

Por causa do conflito de licença, os pontos e o modelo gerados a partir dele ficam só no computador.
