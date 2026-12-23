import numpy as np
import pytest
import torch

from trecho_de_sinal import PASSOS, POR_MAO
from treinar_sinais import OUTRO, aprovados, contar, dividir_reprovados, escolher_limiar, espelhar, respostas_aceitas, variar


def test_entra_no_app_quem_passa_na_media_e_com_cada_pessoa():
    # 5 pessoas, 6 gravações cada
    pessoas = np.tile(np.repeat(list("ABCDE"), 6), 3)
    sinais = np.repeat(["BOM", "FRACO", "SÓ COM QUATRO"], 30)
    acertou = np.ones(90, bool)
    acertou[30:37] = False  # 77% na média
    acertou[60:64] = False  # 87% na média, mas 33% com a pessoa A
    assert aprovados(sinais, pessoas, acertou) == ["BOM"]


def test_a_rede_nunca_ve_metade_dos_reprovados():
    ensina, nunca_vistos = dividir_reprovados(["A", "B", "C", "D", "E"], ["B"])
    assert (ensina, nunca_vistos) == (["A", "D"], ["C", "E"])


def test_o_limiar_recusa_os_desconhecidos():
    classes = ["A", "B", OUTRO]
    respostas = np.array([[0.9, 0.1, 0], [0.72, 0.28, 0], [0.1, 0.1, 0.8]])
    assert escolher_limiar(["A", None, None], respostas, classes) == 0.75
    assert respostas_aceitas(respostas, classes, 0.75).tolist() == ["A", None, None]


def test_contar_separa_erro_de_silencio():
    provas = [("entradas", "A", c, a, m) for c, a, m in [("X", "X", "X"), ("X", "Y", "Y"), ("X", None, "X"), (None, "X", "X"), (None, None, "Y")]]
    conta = contar(provas, "entradas")
    assert conta["certos"] == conta["trocados"] == conta["semResposta"] == pytest.approx(1 / 3)
    assert conta["maisProvavelCerto"] == pytest.approx(2 / 3)
    assert conta["desconhecidosAceitos"] == 0.5


def test_espelhar_duas_vezes_volta_ao_comeco():
    entradas = torch.rand(3, PASSOS, 2 * POR_MAO)
    espelhadas = espelhar(entradas)
    torch.testing.assert_close(espelhar(espelhadas), entradas)
    # a direita vira a esquerda, com o x do pulso invertido, e continua à vista
    torch.testing.assert_close(espelhadas[:, :, 40:43], entradas[:, :, POR_MAO + 40 :] * torch.tensor([-1, 1, 1.0]))


def test_a_mao_ausente_continua_ausente_ao_variar():
    entradas = torch.rand(8, PASSOS, 2 * POR_MAO)
    entradas[:, :, :POR_MAO] = 0
    variadas = variar(entradas, torch.Generator().manual_seed(1)).reshape(8, PASSOS, 2, POR_MAO)
    assert ((variadas == 0).all(dim=(1, 3)).sum(dim=1) == 1).all()
