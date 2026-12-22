import copy
import json
import shutil
import subprocess
from pathlib import Path

import numpy as np
import pytest

from dados import CLASSES, PESSOA_NAO_INFORMADA, ArquivoInvalido, carregar
from normalizar import normalizar

RAIZ = Path(__file__).parents[2]
# o teste em TypeScript (app/src/coleta/contrato.test.ts) confere que o app gera este arquivo
EXEMPLO = json.loads((RAIZ / "fixtures" / "exemplo-de-coleta.json").read_text(encoding="utf-8"))
# o mesmo para fotos de um conjunto público (app/src/extracao/conjunto.test.ts)
CONJUNTO = json.loads((RAIZ / "fixtures" / "exemplo-de-conjunto.json").read_text(encoding="utf-8"))


def salvar(pasta, nome, conteudo):
    (pasta / nome).write_text(json.dumps(conteudo), encoding="utf-8")


def test_le_o_arquivo_exportado_pelo_app(tmp_path):
    salvar(tmp_path, "amostras_P01_2026-12-21.json", EXEMPLO)

    conjunto = carregar(tmp_path)

    assert [a.letra for a in conjunto.amostras] == ["A", "A", "nenhum"]
    assert [a.gravacao for a in conjunto.amostras] == ["0a1b2c3d", "0a1b2c3d", "4e5f6a7b"]
    assert {a.pessoa for a in conjunto.amostras} == {"P01"}
    primeira = EXEMPLO["amostras"][0]
    np.testing.assert_array_equal(
        conjunto.amostras[0].entrada, normalizar(primeira["pontos"], 640, 480, "direita")
    )
    assert conjunto.repetidas == 0
    assert conjunto.versoes_do_mediapipe == {"1.5.0"}


def test_exportacao_repetida_nao_conta_duas_vezes(tmp_path):
    mais_nova = copy.deepcopy(EXEMPLO)
    mais_nova["amostras"].append(dict(mais_nova["amostras"][0], gravacao="99999999"))
    salvar(tmp_path, "amostras_P01_2026-12-21.json", EXEMPLO)
    salvar(tmp_path, "amostras_P01_2026-12-22.json", mais_nova)

    conjunto = carregar(tmp_path)

    assert len(conjunto.amostras) == 4
    assert conjunto.repetidas == 3


def test_mesmo_codigo_de_gravacao_em_outra_pessoa_conta(tmp_path):
    salvar(tmp_path, "amostras_P01_2026-12-21.json", EXEMPLO)
    salvar(tmp_path, "amostras_P02_2026-12-21.json", dict(EXEMPLO, pessoa="P02"))

    assert len(carregar(tmp_path).amostras) == 6


def test_recusa_gravacao_com_duas_letras(tmp_path):
    mudado = copy.deepcopy(EXEMPLO)
    mudado["amostras"][1]["letra"] = "B"
    salvar(tmp_path, "amostras.json", mudado)

    with pytest.raises(ArquivoInvalido, match="duas letras"):
        carregar(tmp_path)


@pytest.mark.parametrize(
    ("mudar", "mensagem"),
    [
        (lambda a: a.update(formato=2), "formato"),
        (lambda a: a.update(consentimento=0), "consentimento"),
        (lambda a: a.update(pessoa="Maria"), "pessoa"),
        (lambda a: a.pop("mediapipe"), "mediapipe"),
        (lambda a: a["amostras"][0].update(letra="H"), "letra"),
        (lambda a: a["amostras"][0].update(mao="Left"), "mão"),
        (lambda a: a["amostras"][0].pop("mao"), "mao"),
        (lambda a: a["amostras"][0]["pontos"].pop(), "21 pontos"),
        (lambda a: a["amostras"][0].update(largura=0), "largura"),
        (lambda a: a["amostras"][0].pop("gravacao"), "gravacao"),
        (lambda a: a["amostras"][0]["pontos"][3].__setitem__(0, float("nan")), "inválidos"),
    ],
)
def test_recusa_arquivo_invalido(tmp_path, mudar, mensagem):
    mudado = copy.deepcopy(EXEMPLO)
    mudar(mudado)
    salvar(tmp_path, "amostras_P01.json", mudado)

    with pytest.raises(ArquivoInvalido, match=mensagem) as erro:
        carregar(tmp_path)
    assert "amostras_P01.json" in str(erro.value)


def test_le_conjunto_publico_que_declara_a_fonte_no_lugar_do_consentimento(tmp_path):
    salvar(tmp_path, "amostras_conjunto.json", CONJUNTO)

    conjunto = carregar(tmp_path)

    assert [(a.letra, a.gravacao) for a in conjunto.amostras] == [("A", "A-1"), ("B", "B-1")]
    assert {a.pessoa for a in conjunto.amostras} == {PESSOA_NAO_INFORMADA}
    assert conjunto.fontes == [CONJUNTO["fonte"]]


@pytest.mark.parametrize(
    ("mudar", "mensagem"),
    [
        (lambda a: a["fonte"].pop("doi"), "fonte precisa"),
        (lambda a: a["fonte"].update(licenca=""), "fonte precisa"),
        (lambda a: a.update(fonte="um site"), "fonte precisa"),
        (lambda a: a.update(pessoa="P01"), "fonte e também"),
        (lambda a: a.update(consentimento=1), "fonte e também"),
    ],
)
def test_recusa_conjunto_publico_mal_descrito(tmp_path, mudar, mensagem):
    mudado = copy.deepcopy(CONJUNTO)
    mudar(mudado)
    salvar(tmp_path, "amostras_conjunto.json", mudado)

    with pytest.raises(ArquivoInvalido, match=mensagem):
        carregar(tmp_path)


def test_recusa_arquivo_que_nao_e_json(tmp_path):
    (tmp_path / "quebrado.json").write_text("{", encoding="utf-8")

    with pytest.raises(ArquivoInvalido, match="quebrado.json"):
        carregar(tmp_path)


def test_pasta_sem_arquivos(tmp_path):
    assert carregar(tmp_path).amostras == []


def test_as_classes_sao_as_mesmas_do_app():
    node = shutil.which("node")
    if not node:
        pytest.skip("Node não instalado")
    programa = (
        "import { CLASSES } from './src/coleta/gravacao.ts';"
        "console.log(JSON.stringify(CLASSES))"
    )

    saida = subprocess.run(
        [node, "--input-type=module", "-e", programa],
        capture_output=True,
        text=True,
        cwd=RAIZ / "app",
        check=True,
    )

    assert list(CLASSES) == json.loads(saida.stdout)
