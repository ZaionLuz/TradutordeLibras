import numpy as np
import pytest

from avaliar import aviso_do_modelo, montar_dobras, relatorio, resumir, tabela_de_inclinacao
from dados import PESSOA_NAO_INFORMADA, Amostra, Conjunto

FONTE = {"nome": "Fotos de exemplo", "doi": "10.0000/exemplo", "licenca": "CC BY 4.0"}


def gravacoes(pessoa, letra, quantas, quadros=3):
    return [
        Amostra(letra, pessoa, f"{pessoa}-{letra}-{g}", np.zeros(63))
        for g in range(quantas)
        for _ in range(quadros)
    ]


def valores(amostras, indices, campo):
    return {getattr(amostras[i], campo) for i in indices}


def indices_de_teste(dobras):
    return sorted(i for dobra in dobras for i in dobra.teste)


def test_com_duas_ou_mais_pessoas_deixa_uma_de_fora_por_vez():
    amostras = [a for p in ("P01", "P02", "P03") for letra in "AB" for a in gravacoes(p, letra, 2)]

    tipo, dobras = montar_dobras(amostras)

    assert tipo == "por pessoa"
    assert [d.nome for d in dobras] == ["P01", "P02", "P03"]
    for dobra in dobras:
        assert valores(amostras, dobra.teste, "pessoa") == {dobra.nome}
        assert dobra.nome not in valores(amostras, dobra.treino, "pessoa")
    assert indices_de_teste(dobras) == list(range(len(amostras)))


def test_com_uma_pessoa_separa_por_gravacao_inteira():
    amostras = gravacoes("P01", "A", 3) + gravacoes("P01", "B", 2)

    tipo, dobras = montar_dobras(amostras)

    assert tipo == "por gravação"
    assert len(dobras) == 3
    for dobra in dobras:
        no_treino = valores(amostras, dobra.treino, "gravacao")
        assert not no_treino & valores(amostras, dobra.teste, "gravacao")
    assert indices_de_teste(dobras) == list(range(len(amostras)))


def test_letra_com_uma_gravacao_so_fica_sempre_no_treino():
    amostras = gravacoes("P01", "A", 2) + gravacoes("P01", "C", 1)
    da_letra_c = {i for i, a in enumerate(amostras) if a.letra == "C"}

    _, dobras = montar_dobras(amostras)

    for dobra in dobras:
        assert da_letra_c <= set(dobra.treino)
        assert not da_letra_c & set(dobra.teste)


def test_letra_que_so_uma_pessoa_gravou_nao_e_testada():
    amostras = gravacoes("P01", "A", 1) + gravacoes("P01", "B", 2) + gravacoes("P02", "A", 1)

    _, dobras = montar_dobras(amostras)

    assert "B" not in valores(amostras, indices_de_teste(dobras), "letra")
    assert valores(amostras, indices_de_teste(dobras), "letra") == {"A"}


def test_modelo_treinado_com_uma_letra_so_nao_testa_nada():
    # sem P02, o treino só teria a letra A: responder "A" daria 100% sem ter aprendido nada
    amostras = gravacoes("P01", "A", 1) + gravacoes("P02", "A", 1) + gravacoes("P02", "B", 1)

    _, dobras = montar_dobras(amostras)

    assert [d.nome for d in dobras] == ["P01"]


def test_sem_como_avaliar():
    tipo, dobras = montar_dobras(gravacoes("P01", "A", 1) + gravacoes("P01", "B", 1))

    assert (tipo, dobras) == ("sem dados", [])


def exemplo_na_mao():
    """A: 3 certas de 4. B: 1 certa de 2. C: nenhuma testada."""
    amostras = gravacoes("P01", "A", 2, 1) + gravacoes("P02", "A", 2, 1)
    amostras += gravacoes("P01", "B", 1, 1) + gravacoes("P02", "B", 1, 1)
    amostras += gravacoes("P01", "C", 1, 1)
    certo_a, errado_a_b = [0.9, 0.05, 0.05], [0.3, 0.6, 0.1]
    certo_b, errado_b_a = [0.05, 0.9, 0.05], [0.6, 0.3, 0.1]
    probabilidades = np.array([certo_a, certo_a, certo_a, errado_a_b, certo_b, errado_b_a])
    return amostras, resumir(amostras, ["A", "B", "C"], "por pessoa", range(6), probabilidades)


def test_resumo_bate_com_a_conta_na_mao():
    _, resultado = exemplo_na_mao()

    np.testing.assert_array_equal(resultado.matriz, [[3, 1, 0], [1, 1, 0], [0, 0, 0]])
    assert resultado.por_letra == {"A": 0.75, "B": 0.5, "C": None}
    assert resultado.media == pytest.approx(0.625)
    # as amostras 0, 1, 4 são de P01 (todas certas); 2, 3, 5 são de P02 (1 de 3)
    assert resultado.por_pessoa == {"P01": 1.0, "P02": pytest.approx(1 / 3)}
    limiares = {limiar: (aceitas, acerto) for limiar, aceitas, acerto in resultado.limiares}
    assert limiares[0.5] == (1.0, pytest.approx(4 / 6))
    assert limiares[0.8] == (pytest.approx(4 / 6), 1.0)
    assert limiares[0.95] == (0.0, None)


def test_relatorio_diz_o_que_nao_foi_avaliado():
    amostras, resultado = exemplo_na_mao()

    texto = relatorio(resultado, Conjunto(amostras, 5, {"1.5.0"}), ["A", "B", "C"], 0.8, 100, "2026-12-22")

    assert "| A | 75,0% | 4 | 4 | 2 |" in texto
    assert "| C | não avaliável (só 1 pessoa gravou) | 1 | 1 | 1 |" in texto
    assert "Média das letras avaliadas: 62,5% (2 de 3)" in texto
    assert "Sem nenhuma amostra: D, E, F, G" in texto
    assert "Amostras repetidas ignoradas: 5" in texto
    assert "uma pessoa só" not in texto
    assert "- Épocas de treino: 100" in texto
    # quem rodar de novo com outro --limiar não pode receber uma frase falsa
    assert "Limiar gravado no modelo: 0,8. Se ele foi escolhido olhando esta tabela" in texto
    assert "escolhido antes" not in texto


def test_relatorio_avisa_quando_so_ha_uma_pessoa():
    amostras = gravacoes("P01", "A", 1) + gravacoes("P01", "B", 1)
    resultado = resumir(amostras, ["A", "B"], "sem dados", [], np.empty((0, 2)))

    texto = relatorio(resultado, Conjunto(amostras, 0, {"1.5.0"}), ["A", "B"], 0.8, 100, "2026-12-22")

    assert "não prova que funciona com outras pessoas" in texto
    assert "| A | não avaliável (só 1 gravação) | 3 | 1 | 1 |" in texto
    assert "Não deu para avaliar" in texto


def blocos(letra, quantos, quadros=3):
    """Como um conjunto público chega: sem pessoa, com as fotos de cada letra em blocos."""
    return [
        Amostra(letra, PESSOA_NAO_INFORMADA, f"{letra}-{b}", np.zeros(63))
        for b in range(quantos)
        for _ in range(quadros)
    ]


def test_conjunto_publico_e_avaliado_por_bloco_e_nao_conta_pessoas():
    amostras = blocos("A", 2) + blocos("B", 2)

    tipo, dobras = montar_dobras(amostras)
    resultado = resumir(amostras, ["A", "B"], tipo, [0, 1], np.array([[0.9, 0.1]] * 2))
    conjunto = Conjunto(amostras, 0, {"1.5.0"}, [FONTE])
    texto = relatorio(resultado, conjunto, ["A", "B"], 0.8, 100, "2026-12-22")

    assert (tipo, len(dobras)) == ("por bloco", 2)
    assert "- Pessoas: não informado (conjunto público)" in texto
    assert "- Fonte: Fotos de exemplo, DOI 10.0000/exemplo (licença declarada: CC BY 4.0)" in texto
    assert "- Blocos de fotos: 4" in texto
    assert "Avaliação por blocos" in texto
    assert "| A | 100,0% | 6 | 2 | não informado |" in texto
    assert "A pessoa é a mesma" not in texto
    assert "uma pessoa só" not in texto


def test_aviso_do_modelo_diz_o_que_ele_nao_garante():
    publico = aviso_do_modelo(blocos("A", 1) + blocos("B", 1), ["A", "B"])
    duas_pessoas = gravacoes("P01", "A", 1) + gravacoes("P02", "A", 1)

    assert "conjunto público" in publico
    assert "nenhum sinal" in publico
    assert "uma pessoa só" not in publico
    assert aviso_do_modelo(duas_pessoas, ["A", "nenhum"]) is None
    assert "nenhum sinal" in aviso_do_modelo(duas_pessoas, ["A", "B"])


def test_tabela_de_inclinacao_so_conta_o_acerto_com_confianca():
    certas = np.array([0, 0, 1])
    em_pe = np.array([[0.9, 0.1], [0.7, 0.3], [0.1, 0.9]])  # a segunda acerta, mas sem confiança
    inclinada = np.array([[0.1, 0.9], [0.1, 0.9], [0.1, 0.9]])

    texto = tabela_de_inclinacao(["A", "B"], certas, {0: em_pe, 20: inclinada}, 0.8)

    assert "| letra | 0° | 20° |" in texto
    assert "| A | 50,0% | 0,0% |" in texto
    assert "| B | 100,0% | 100,0% |" in texto
    assert "| média | 75,0% | 50,0% |" in texto


def test_tabela_de_inclinacao_pula_a_letra_que_nao_foi_testada():
    texto = tabela_de_inclinacao(["A", "B"], np.array([0]), {0: np.array([[0.9, 0.1]])}, 0.8)

    assert "| B |" not in texto
    assert "| média | 100,0% |" in texto
