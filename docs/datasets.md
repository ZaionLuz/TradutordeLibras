# Datasets públicos de Libras

Pesquisa de 22/12/2026. **Nenhum arquivo foi baixado.** As licenças abaixo são o que cada página declara; não é uma análise jurídica.

## Recomendação

Não usar nenhum por enquanto e coletar as próprias amostras. Sobre os dois do alfabeto:

- são de **imagens**, e o nosso modelo usa os pontos da mão (seria preciso passar o MediaPipe em cada imagem);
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

## Antes de usar qualquer um

Baixar só com autorização, citar os autores (a CC BY exige) e usar apenas no treino, nunca no teste.
