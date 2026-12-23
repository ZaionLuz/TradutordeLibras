"""Lê os arquivos JSON de amostras.

São de dois tipos: os exportados pela tela de coleta (formato em docs/coleta.md), com pessoa e
consentimento, e os de conjuntos públicos, que no lugar disso declaram a fonte e a licença.
"""

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

from normalizar import normalizar

LETRAS = tuple("ABCDEFGILMNOPQRSTUVW")  # sem movimento; o app lê Ç H J K X Y Z por regras
SEM_SINAL = "nenhum"
CLASSES = LETRAS + (SEM_SINAL,)
VERSAO_DO_FORMATO = 1
VERSAO_DO_CONSENTIMENTO = 1
# conjuntos públicos não dizem quem aparece nas fotos: todas contam como um grupo só
PESSOA_NAO_INFORMADA = "não informado"


class ArquivoInvalido(ValueError):
    pass


@dataclass(frozen=True)
class Amostra:
    letra: str
    pessoa: str
    gravacao: str
    entrada: np.ndarray  # os 63 números normalizados


@dataclass
class Conjunto:
    amostras: list
    repetidas: int  # amostras ignoradas por já estarem em outro arquivo
    versoes_do_mediapipe: set
    fontes: list = field(default_factory=list)  # conjuntos públicos usados


def _exigir(condicao, mensagem):
    if not condicao:
        raise ArquivoInvalido(mensagem)


def _ler_amostra(pessoa, dados):
    _exigir(isinstance(dados, dict), "não é um objeto")
    _exigir(dados.get("letra") in CLASSES, f"letra desconhecida: {dados.get('letra')!r}")
    gravacao = dados.get("gravacao")
    _exigir(isinstance(gravacao, str) and gravacao, "falta o código da gravacao")
    for campo in ("largura", "altura"):
        valor = dados.get(campo)
        _exigir(isinstance(valor, (int, float)) and valor > 0, f"{campo} inválida")
    try:
        entrada = normalizar(dados["pontos"], dados["largura"], dados["altura"], dados["mao"])
    except KeyError as erro:
        raise ArquivoInvalido(f"falta o campo {erro}") from erro
    except (TypeError, ValueError) as erro:
        raise ArquivoInvalido(str(erro)) from erro
    _exigir(np.isfinite(entrada).all(), "pontos com valores inválidos")
    return Amostra(dados["letra"], pessoa, gravacao, entrada)


def _ler_arquivo(caminho):
    try:
        dados = json.loads(caminho.read_text(encoding="utf-8"))
    except ValueError as erro:
        raise ArquivoInvalido(f"não é um JSON válido ({erro})") from erro
    _exigir(isinstance(dados, dict), "o conteúdo não é um objeto")
    _exigir(dados.get("formato") == VERSAO_DO_FORMATO, "formato desconhecido")
    fonte = dados.get("fonte")
    if fonte is None:
        _exigir(dados.get("consentimento") == VERSAO_DO_CONSENTIMENTO, "sem consentimento registrado")
        _exigir(re.fullmatch(r"P\d\d", str(dados.get("pessoa"))), "código de pessoa inválido")
        pessoa = dados["pessoa"]
    else:
        # quem publicou não pediu o consentimento desta coleta: não dá para registrar um
        _exigir(
            "pessoa" not in dados and "consentimento" not in dados,
            "tem fonte e também pessoa ou consentimento",
        )
        _exigir(
            isinstance(fonte, dict)
            and all(isinstance(fonte.get(c), str) and fonte[c] for c in ("nome", "doi", "licenca")),
            "a fonte precisa de nome, doi e licenca",
        )
        pessoa = PESSOA_NAO_INFORMADA
    _exigir(isinstance(dados.get("mediapipe"), str), "falta a versão do mediapipe")
    _exigir(isinstance(dados.get("amostras"), list), "falta a lista de amostras")

    amostras = []
    for numero, item in enumerate(dados["amostras"], 1):
        try:
            amostras.append(_ler_amostra(pessoa, item))
        except ArquivoInvalido as erro:
            raise ArquivoInvalido(f"amostra {numero}: {erro}") from erro
    return dados["mediapipe"], fonte, amostras


def carregar(pasta):
    """Lê todos os .json da pasta. Uma gravação exportada duas vezes conta uma vez só."""
    origem = {}  # (pessoa ou fonte, gravacao) -> (arquivo onde apareceu primeiro, letra)
    conjunto = Conjunto([], 0, set())
    for caminho in sorted(Path(pasta).glob("*.json")):
        try:
            mediapipe, fonte, amostras = _ler_arquivo(caminho)
            conjunto.versoes_do_mediapipe.add(mediapipe)
            if fonte and fonte not in conjunto.fontes:
                conjunto.fontes.append(fonte)
            for amostra in amostras:
                chave = (fonte["doi"] if fonte else amostra.pessoa, amostra.gravacao)
                arquivo, letra = origem.setdefault(chave, (caminho.name, amostra.letra))
                _exigir(letra == amostra.letra, f"a gravação {amostra.gravacao} tem duas letras")
                if arquivo == caminho.name:
                    conjunto.amostras.append(amostra)
                else:
                    conjunto.repetidas += 1
        except ArquivoInvalido as erro:
            raise ArquivoInvalido(f"{caminho.name}: {erro}") from erro
    return conjunto
