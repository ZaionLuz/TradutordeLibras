"""Lê o LIBRAS-EQT-UECE (Landmarks.zip) e diz quem aparece em cada gravação.

As pastas "INFORMANTE 1" a "INFORMANTE 5" numeram só as cinco pessoas presentes em cada sessão de
gravação: o mesmo número é outra pessoa em outra sessão, e ao todo são seis. Dos sinais 91 a 115, as
pastas ainda trocam no meio. A tabela abaixo foi montada pelos números dos arquivos e conferida pelo
formato do rosto (docs/decisoes.md); as letras A a F não identificam ninguém.
"""

import io
import re
import zipfile
from dataclasses import dataclass

import numpy as np

QUADROS_POR_SEGUNDO = 30
# Os pontos vêm como fração da largura e da altura. Com esta proporção (16:9), a palma tem o mesmo
# tamanho deitada e em pé.
PROPORCAO = 1.78

# último sinal da sessão -> pessoa de cada pasta
SESSOES = (
    (90, dict(zip(range(1, 6), "ABCDE"))),
    (115, None),  # pelos arquivos, em _pessoa_da_sessao_2
    (145, dict(zip(range(1, 6), "CFDAB"))),
    (179, dict(zip(range(1, 6), "FCDEB"))),
    (233, dict(zip(range(1, 6), "EBFAC"))),
)

# As pastas com mais de uma palavra que entram, escolhidas pelo nome e pela duração, antes de qualquer
# treino. A regra está em docs/sinais.md.
EXPRESSOES = {
    5, 12, 88, 103, 136, 139, 140, 141, 142, 144, 165, 172, 176, 177, 178, 179, 200, 201, 202, 228, 231, 233,
}  # fmt: skip


@dataclass
class Gravacao:
    arquivo: str  # nome dentro do zip
    sinal: str
    pessoa: str
    sessao: int
    pontos: np.ndarray  # quadros x 2 mãos (esquerda, direita) x 21 x 2, com NaN onde não há mão


def _pessoa_da_sessao_2(arquivo):
    for ultimo, pessoa in ((2882, "F"), (3037, "C"), (3166, "D"), (4314, "B"), (4812, "D")):
        if arquivo <= ultimo:
            return pessoa
    return "A"


def quem(numero_do_sinal, informante, arquivo):
    """Devolve (sessão, pessoa)."""
    for sessao, (ultimo, pessoas) in enumerate(SESSOES, start=1):
        if numero_do_sinal <= ultimo:
            return sessao, pessoas[informante] if pessoas else _pessoa_da_sessao_2(arquivo)
    raise ValueError(f"Sinal desconhecido: {numero_do_sinal}")


def separar_maos(bruto):
    """126 números por quadro: 21 pontos (x, y, z) da mão esquerda e 21 da direita; zeros sem mão."""
    maos = bruto.reshape(-1, 2, 21, 3)[..., :2].astype("float64")
    maos[np.abs(maos).sum(axis=(2, 3)) == 0] = np.nan
    return maos * [PROPORCAO, 1]


def entra(numero, nome):
    """As pastas com uma palavra são sinais isolados; das outras, só as expressões da lista."""
    return len(nome.split()) == 1 or numero in EXPRESSOES


def carregar(caminho):
    """Os sinais isolados e as expressões. "Oscilar", que tem duas pastas, vira um só."""
    gravacoes = []
    with zipfile.ZipFile(caminho) as arquivo:
        for nome in sorted(n for n in arquivo.namelist() if "(Hand Landmarks)" in n and n.endswith(".npy")):
            _, _, pasta, informante, gravacao = nome.split("/")
            numero, sinal = re.fullmatch(r"(\d+)_(.+)", pasta).groups()
            if not entra(int(numero), sinal):
                continue
            sessao, pessoa = quem(
                int(numero), int(informante.split()[-1]), int(re.search(r"IMG_(\d{4})", gravacao)[1])
            )
            bruto = np.load(io.BytesIO(arquivo.read(nome)), allow_pickle=False)
            gravacoes.append(Gravacao(nome, sinal.strip().upper(), pessoa, sessao, separar_maos(bruto)))
    return gravacoes
