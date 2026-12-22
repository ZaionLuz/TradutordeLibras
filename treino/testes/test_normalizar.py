import json
import shutil
import subprocess
from pathlib import Path

import numpy as np
import pytest

from normalizar import VERSAO_DA_NORMALIZACAO, normalizar

RAIZ = Path(__file__).parents[2]
FIXTURES = json.loads((RAIZ / "fixtures" / "normalizacao.json").read_text(encoding="utf-8"))


def test_usa_a_mesma_versao_dos_casos():
    assert VERSAO_DA_NORMALIZACAO == FIXTURES["versao"]


@pytest.mark.parametrize("caso", FIXTURES["casos"], ids=[c["nome"] for c in FIXTURES["casos"]])
def test_casos_iguais_aos_do_typescript(caso):
    resultado = normalizar(caso["pontos"], caso["largura"], caso["altura"], caso["mao"])

    assert resultado.shape == (63,)
    np.testing.assert_allclose(resultado, caso["esperado"], rtol=0, atol=1e-9)


def test_mesmo_resultado_que_o_typescript_em_maos_aleatorias():
    node = shutil.which("node")
    if not node:
        pytest.skip("Node não instalado")
    gerador = np.random.default_rng(0)
    casos = [
        {
            "pontos": gerador.random((21, 3)).tolist(),
            "largura": int(gerador.integers(100, 2000)),
            "altura": int(gerador.integers(100, 2000)),
            "mao": mao,
        }
        for mao in ["direita", "esquerda"] * 25
    ]
    # o Node 22.18+ executa o arquivo .ts direto
    programa = (
        "import { normalizar } from './src/modelo/normalizar.ts';"
        "let texto = ''; for await (const parte of process.stdin) texto += parte;"
        "console.log(JSON.stringify(JSON.parse(texto).map(normalizar)))"
    )
    saida = subprocess.run(
        [node, "--input-type=module", "-e", programa],
        input=json.dumps(casos),
        capture_output=True,
        text=True,
        cwd=RAIZ / "app",
        check=True,
    )

    python = [normalizar(**caso) for caso in casos]
    np.testing.assert_allclose(json.loads(saida.stdout), python, rtol=0, atol=1e-12)


def test_nao_divide_por_zero():
    resultado = normalizar([[0.5, 0.5, 0.0]] * 21, 640, 480, "direita")

    assert not np.any(resultado)


def test_recusa_lado_desconhecido():
    with pytest.raises(ValueError):
        normalizar([[0.5, 0.5, 0.0]] * 21, 640, 480, "Left")
