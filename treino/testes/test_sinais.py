import json
import shutil
import subprocess
from pathlib import Path

import numpy as np
import pytest

from conjunto_uece import entra, quem, separar_maos
from trecho_de_sinal import PASSOS, POR_MAO, montar_entrada

MAO = np.stack([np.linspace(0, 0.05, 21), -np.linspace(0, 0.2, 21)], axis=1)


def filme(caminho, fps=30, outra=None):
    """Duas mãos: a direita segue o caminho; a esquerda fica fora ou onde `outra` mandar."""
    maos = np.full((len(caminho), 2, 21, 2), np.nan)
    maos[:, 1] = MAO + np.asarray(caminho)[:, None]
    if outra is not None:
        maos[:, 0] = MAO + np.asarray(outra)[:, None]
    return maos, np.arange(len(caminho)) / fps


def sinal(parado=15, fps=30):
    """Sobe do repouso, anda para o lado no alto e desce."""
    passo = 30 / fps
    x = lambda *v: list(np.interp(np.arange(0, 60, passo), [0, 15, 45, 60], v))
    voo = list(zip(x(0.5, 0.5, 0.9, 0.9), x(0.9, 0.4, 0.4, 0.9)))
    n = int(parado / passo)
    return [voo[0]] * n + voo + [voo[-1]] * n


def test_a_mesma_pasta_e_outra_pessoa_em_outra_sessao():
    assert quem(1, 1, 738) == (1, "A")
    assert quem(120, 1, 5160) == (3, "C")
    # do sinal 99 ao 111, as pastas 2 e 3 estão trocadas
    assert quem(98, 3, 2773)[1] == quem(99, 2, 2779)[1] == "F"
    assert quem(112, 4, 3014)[1] == quem(91, 2, 2883)[1] == "C"


@pytest.mark.parametrize("numero", [2, 91, 98, 99, 111])
def test_cada_sinal_tem_cinco_pessoas_diferentes(numero):
    arquivos = {2: [1, 1, 1, 1, 1], 91: [4814, 2883, 2731, 3038, 4163], 98: [4856, 2928, 2773, 3083, 4205],
                99: [4862, 2779, 2934, 3089, 4211], 111: [4935, 2851, 3008, 3161, 4284]}[numero]
    assert len({quem(numero, i + 1, a)[1] for i, a in enumerate(arquivos)}) == 5


def test_frases_longas_ou_incompletas_ficam_de_fora():
    assert entra(2, "Sim") and entra(103, "Não sei")
    assert not entra(22, "Desejo do mês de") and not entra(232, "Sim, está certo")


def test_zeros_viram_mao_ausente():
    bruto = np.ones((2, 126), "float32")
    bruto[1, :63] = 0
    maos = separar_maos(bruto)
    assert np.isnan(maos[1, 0]).all() and not np.isnan(maos[1, 1]).any()


def test_forma_e_mao_ausente():
    entrada = montar_entrada(*filme(sinal()))
    assert entrada.shape == (PASSOS, 2 * POR_MAO)
    assert (entrada[:, :POR_MAO] == 0).all()
    assert (entrada[:, -1] == 1).all()


def test_nada_se_mexeu():
    assert montar_entrada(*filme([(0.5, 0.5)] * 40)) is None
    assert montar_entrada(np.full((5, 2, 21, 2), np.nan), np.arange(5) / 30) is None


def test_mao_em_repouso_nao_conta():
    caminho = sinal()
    com_repouso = montar_entrada(*filme(caminho, outra=[(0.2, 0.9)] * len(caminho)))
    np.testing.assert_allclose(com_repouso, montar_entrada(*filme(caminho)))


def test_a_espera_o_lugar_e_o_tamanho_nao_mudam_a_entrada():
    esperado = montar_entrada(*filme(sinal()))
    maos, tempos = filme(sinal(parado=40))
    np.testing.assert_allclose(montar_entrada(maos * 1.7 + 0.3, tempos), esperado, atol=1e-5)


def test_metade_dos_quadros_da_quase_o_mesmo():
    metade = montar_entrada(*filme(sinal(fps=15), fps=15))
    diferenca = np.abs(metade - montar_entrada(*filme(sinal()))).max(axis=1)
    # nas pontas, um quadro a 15 por segundo já é 0,37 palma de subida ou descida
    assert diferenca[6:26].max() < 0.2 and diferenca.max() < 0.75


def test_sem_subida_e_descida():
    pulso_y = montar_entrada(*filme(sinal()))[:, -2]
    # a mão sobe 0,5, que são 5,4 palmas de 0,092; do meio da subida em diante, sobra metade
    assert 2 < np.ptp(pulso_y) < 2.8


def no_typescript(filmes):
    """Roda app/src/vocabulario/trecho.ts com os mesmos filmes."""
    node = shutil.which("node")
    if not node:
        pytest.skip("Node não instalado")
    momentos = [
        [
            {"tempo": float(t), "maos": [None if np.isnan(m[0, 0]) else m.tolist() for m in quadro]}
            for quadro, t in zip(maos, tempos)
        ]
        for maos, tempos in filmes
    ]
    programa = (
        "import { montarEntrada } from './src/vocabulario/trecho.ts';"
        "let texto = ''; for await (const parte of process.stdin) texto += parte;"
        "console.log(JSON.stringify(JSON.parse(texto).map((m) => { const e = montarEntrada(m); return e && [...e] })))"
    )
    raiz = Path(__file__).parents[2]
    saida = subprocess.run(
        [node, "--input-type=module", "-e", programa],
        input=json.dumps(momentos), capture_output=True, text=True, cwd=raiz / "app", check=True,
    )
    return json.loads(saida.stdout)


def test_python_e_typescript_dao_a_mesma_entrada():
    acaso = np.random.default_rng(0)
    filmes = [filme([(0.5, 0.5)] * 40), (np.full((5, 2, 21, 2), np.nan), np.arange(5) / 30)]
    for _ in range(30):
        n = int(acaso.integers(8, 90))
        maos = np.cumsum(acaso.normal(0, 0.03, (n, 2, 21, 2)), axis=0) + acaso.random((1, 2, 21, 2)) * 0.2
        maos[acaso.random((n, 2)) < acaso.random() * 0.8] = np.nan  # a mão some e volta
        filmes.append((maos, np.cumsum(acaso.uniform(0.02, 0.09, n))))
    python = [montar_entrada(*f) for f in filmes]

    assert sum(e is not None for e in python) > 25
    for esperado, obtido in zip(python, no_typescript(filmes)):
        assert (esperado is None) == (obtido is None)
        if esperado is not None:
            np.testing.assert_allclose(np.reshape(obtido, esperado.shape), esperado, atol=1e-5)
