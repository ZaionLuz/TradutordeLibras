"""Testa o treino com mãos inventadas. Nenhum número daqui vale como resultado."""

import json

import numpy as np
import onnxruntime
import pytest
import torch

from dados import carregar
from treinar import (
    criar_rede,
    exportar_onnx,
    girar,
    inclinar,
    main,
    probabilidades,
    treinar_rede,
)


def salvar_coleta(pasta, pessoa, letras, gravacoes=2, quadros=8, fonte=None):
    """Cada letra é uma forma sorteada, igual para todas as pessoas; cada quadro tem um ruído."""
    ruido = np.random.default_rng(int(pessoa[1:]))
    amostras = []
    for letra in letras:
        forma = np.random.default_rng(list(letra.encode())).random((21, 3))
        for g in range(gravacoes):
            for q in range(quadros):
                pontos = (forma + ruido.normal(0, 0.005, forma.shape)).tolist()
                amostras.append(
                    {
                        "letra": letra,
                        "gravacao": f"{letra}-{g}",
                        "tempoMs": q * 100,
                        "largura": 640,
                        "altura": 480,
                        "mao": "direita",
                        "confiancaDaMao": 0.9,
                        "pontos": pontos,
                        "pontosMundo": pontos,
                    }
                )
    arquivo = {
        "formato": 1,
        "pessoa": pessoa,
        "mediapipe": "1.5.0",
        "consentimento": 1,
        "exportadoEm": "2026-12-22",
        "amostras": amostras,
    }
    if fonte:  # conjunto público: a origem no lugar de pessoa e consentimento
        del arquivo["pessoa"], arquivo["consentimento"]
        arquivo["fonte"] = fonte
    pasta.mkdir(exist_ok=True)
    (pasta / f"amostras_{pessoa}.json").write_text(json.dumps(arquivo), encoding="utf-8")


def rodar(tmp_path):
    main(["--amostras", str(tmp_path / "amostras"), "--saida", str(tmp_path / "saida"), "--epocas", "60"])
    saida = tmp_path / "saida"
    metadados = json.loads((saida / "letras.json").read_text(encoding="utf-8"))
    return saida, metadados, (saida / "relatorio.md").read_text(encoding="utf-8")


def rodar_onnx(caminho, entradas):
    sessao = onnxruntime.InferenceSession(caminho, providers=["CPUExecutionProvider"])
    entrada, = sessao.get_inputs()
    saida, = sessao.get_outputs()
    assert (entrada.name, entrada.shape, saida.name) == ("pontos", [1, 63], "probabilidades")
    linhas = np.asarray(entradas, dtype=np.float32)
    return np.concatenate([sessao.run(None, {"pontos": linha[None]})[0] for linha in linhas])


def test_onnx_da_o_mesmo_resultado_que_o_pytorch(tmp_path):
    torch.manual_seed(1)
    rede = criar_rede(3).eval()
    entradas = np.random.default_rng(1).normal(0, 1, (20, 63))

    exportar_onnx(rede, tmp_path / "rede.onnx")

    assert [p.name for p in tmp_path.iterdir()] == ["rede.onnx"]  # sem arquivo .data ao lado
    np.testing.assert_allclose(
        rodar_onnx(tmp_path / "rede.onnx", entradas), probabilidades(rede, entradas), rtol=0, atol=1e-6
    )


def test_a_mesma_entrada_da_o_mesmo_modelo():
    entradas = np.random.default_rng(2).normal(0, 1, (40, 63))
    rotulos = np.arange(40) % 2

    primeira = probabilidades(treinar_rede(entradas, rotulos, 2, epocas=3), entradas)
    segunda = probabilidades(treinar_rede(entradas, rotulos, 2, epocas=3), entradas)

    np.testing.assert_array_equal(primeira, segunda)


def test_girar_roda_cada_mao_em_torno_do_pulso():
    maos = torch.zeros(2, 21, 3)
    maos[:, 9] = torch.tensor([0.0, -1.0, 0.5])  # dedo médio para cima (y cresce para baixo)

    giradas = girar(maos.flatten(1), torch.tensor([90.0, 0.0])).reshape(2, 21, 3)

    np.testing.assert_allclose(giradas[0, 9], [1, 0, 0.5], atol=1e-6)  # a profundidade não muda
    np.testing.assert_allclose(giradas[1, 9], [0, -1, 0.5], atol=1e-6)
    np.testing.assert_array_equal(giradas[:, 0], 0)


def test_inclinar_leva_todas_as_maos_ao_mesmo_angulo():
    maos = torch.zeros(2, 21, 3)
    maos[0, 9] = torch.tensor([1.0, -1.0, 0.0])
    maos[1, 9] = torch.tensor([-0.5, -2.0, 0.0])

    em_pe = inclinar(maos.flatten(1), 0).reshape(2, 21, 3)[:, 9]
    para_o_polegar = inclinar(maos.flatten(1), 90).reshape(2, 21, 3)[:, 9]

    np.testing.assert_allclose(em_pe[:, 0], 0, atol=1e-6)
    assert (em_pe[:, 1] < 0).all()
    np.testing.assert_allclose(para_o_polegar[:, 1], 0, atol=1e-6)
    assert (para_o_polegar[:, 0] > 0).all()


def test_reconhece_a_mao_inclinada_mesmo_treinando_so_com_ela_em_pe():
    sorteio = np.random.default_rng(3)
    # mãos parecidas entre si, como U e V: a inclinação muda mais do que a troca de letra
    formas = sorteio.normal(0, 1, 63) + sorteio.normal(0, 0.2, (8, 63))
    entradas = np.repeat(formas, 20, axis=0) + sorteio.normal(0, 0.03, (160, 63))
    rotulos = np.repeat(np.arange(8), 20)

    rede = treinar_rede(entradas, rotulos, 8, epocas=60)

    for graus in (-30.0, 30.0):
        respostas = probabilidades(rede, girar(torch.as_tensor(formas).float(), torch.full((8,), graus)))
        assert (respostas[range(8), range(8)] >= 0.8).all()


def test_treino_completo_com_duas_pessoas(tmp_path):
    for pessoa in ("P01", "P02"):
        salvar_coleta(tmp_path / "amostras", pessoa, ["nenhum", "B", "A"])

    saida, metadados, texto = rodar(tmp_path)

    assert sorted(p.name for p in saida.iterdir()) == ["letras.json", "letras.onnx", "relatorio.md"]
    assert metadados["classes"] == ["A", "B", "nenhum"]  # a ordem das saídas do modelo
    assert metadados["versaoDaNormalizacao"] == 1
    assert metadados["mediapipe"] == ["1.5.0"]
    assert (metadados["limiar"], metadados["epocas"]) == (0.8, 60)
    assert (metadados["avaliacao"], metadados["pessoas"], metadados["aviso"]) == ("por pessoa", 2, None)
    assert metadados["media"] > 0.9
    assert "Avaliação por pessoa" in texto
    assert "## Mão inclinada" in texto

    amostras = carregar(tmp_path / "amostras").amostras
    respostas = rodar_onnx(saida / "letras.onnx", [a.entrada for a in amostras])
    np.testing.assert_allclose(respostas.sum(axis=1), 1, rtol=0, atol=1e-5)
    acertos = [metadados["classes"][r] == a.letra for r, a in zip(respostas.argmax(axis=1), amostras)]
    assert np.mean(acertos) > 0.9


def test_uma_pessoa_so_fica_registrado(tmp_path):
    salvar_coleta(tmp_path / "amostras", "P01", ["A", "B"])

    _, metadados, texto = rodar(tmp_path)

    assert (metadados["avaliacao"], metadados["pessoas"]) == ("por gravação", 1)
    assert "não prova que funciona com outras pessoas" in metadados["aviso"]
    assert "não prova que funciona com outras pessoas" in texto


def test_conjunto_publico_fica_registrado_como_tal(tmp_path):
    fonte = {"nome": "Fotos de exemplo", "doi": "10.0000/exemplo", "licenca": "CC BY 4.0"}
    salvar_coleta(tmp_path / "amostras", "P01", ["A", "B"], fonte=fonte)

    _, metadados, texto = rodar(tmp_path)

    assert (metadados["avaliacao"], metadados["pessoas"]) == ("por bloco", None)
    assert "conjunto público" in metadados["aviso"]
    assert "Avaliação por blocos" in texto


def test_sem_como_avaliar_ainda_exporta_o_modelo(tmp_path):
    salvar_coleta(tmp_path / "amostras", "P01", ["A", "B"], gravacoes=1)

    saida, metadados, texto = rodar(tmp_path)

    assert (metadados["avaliacao"], metadados["media"]) == ("sem dados", None)
    assert "Não deu para avaliar" in texto
    assert "Mão inclinada" not in texto
    assert (saida / "letras.onnx").exists()


def test_precisa_de_pelo_menos_duas_classes(tmp_path):
    salvar_coleta(tmp_path / "amostras", "P01", ["A"])

    with pytest.raises(SystemExit, match="pelo menos 2"):
        rodar(tmp_path)


def test_recusa_arquivo_invalido_com_mensagem(tmp_path):
    (tmp_path / "amostras").mkdir()
    (tmp_path / "amostras" / "ruim.json").write_text("{}", encoding="utf-8")

    with pytest.raises(SystemExit, match="ruim.json"):
        rodar(tmp_path)
