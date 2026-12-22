"""Treina o modelo das letras, avalia e exporta para ONNX.

Uso (dentro de treino/):  .venv/Scripts/python treinar.py
"""

import argparse
import datetime
import json
import logging
import sys
from pathlib import Path

import numpy as np
import torch
from torch import nn

from avaliar import aviso_do_modelo, montar_dobras, relatorio, resumir
from dados import CLASSES, PESSOA_NAO_INFORMADA, ArquivoInvalido, carregar
from normalizar import VERSAO_DA_NORMALIZACAO

PASTA = Path(__file__).resolve().parent
# Valores fixos, escolhidos antes de ver qualquer resultado: assim nada é ajustado olhando o teste.
EPOCAS = 100
LOTE = 64
TAXA_DE_APRENDIZADO = 1e-3
LIMIAR = 0.8  # com confiança menor, o app vai mostrar "não reconhecido"
SEMENTE = 0


def criar_rede(quantas_classes):
    """63 números (21 pontos × x, y, z) entram; sai uma nota para cada classe."""
    return nn.Sequential(
        nn.Linear(63, 128),
        nn.ReLU(),
        nn.Dropout(0.2),
        nn.Linear(128, 64),
        nn.ReLU(),
        nn.Dropout(0.2),
        nn.Linear(64, quantas_classes),
    )


def treinar_rede(entradas, rotulos, quantas_classes, epocas=EPOCAS):
    torch.manual_seed(SEMENTE)
    rede = criar_rede(quantas_classes)
    entradas = torch.as_tensor(np.asarray(entradas), dtype=torch.float32)
    rotulos = torch.as_tensor(np.asarray(rotulos), dtype=torch.long)
    otimizador = torch.optim.Adam(rede.parameters(), lr=TAXA_DE_APRENDIZADO, weight_decay=1e-4)
    rede.train()
    for _ in range(epocas):
        for lote in torch.randperm(len(entradas)).split(LOTE):
            otimizador.zero_grad()
            nn.functional.cross_entropy(rede(entradas[lote]), rotulos[lote]).backward()
            otimizador.step()
    return rede.eval()


def probabilidades(rede, entradas):
    with torch.no_grad():
        notas = rede(torch.as_tensor(np.asarray(entradas), dtype=torch.float32))
    return torch.softmax(notas, dim=1).numpy()


def exportar_onnx(rede, caminho):
    """O softmax vai dentro do arquivo: o navegador já recebe probabilidades."""
    # o exportador avisa que o torchvision não está instalado; o modelo não usa
    logging.getLogger("torch.onnx._internal.exporter._registration").setLevel(logging.ERROR)
    torch.onnx.export(
        nn.Sequential(rede, nn.Softmax(dim=1)).eval(),
        (torch.zeros(1, 63),),  # uma mão por vez
        caminho,
        input_names=["pontos"],
        output_names=["probabilidades"],
        dynamo=True,
        external_data=False,  # um arquivo só, que o navegador baixa de uma vez
        verbose=False,
    )


def main(argumentos=None):
    opcoes = argparse.ArgumentParser(description="Treina o modelo das letras.")
    opcoes.add_argument("--amostras", type=Path, default=PASTA.parent / "dados" / "amostras")
    opcoes.add_argument("--saida", type=Path, default=PASTA / "saida")
    opcoes.add_argument("--epocas", type=int, default=EPOCAS)
    opcoes.add_argument("--limiar", type=float, default=LIMIAR)
    args = opcoes.parse_args(argumentos)

    try:
        conjunto = carregar(args.amostras)
    except ArquivoInvalido as erro:
        sys.exit(f"Arquivo inválido: {erro}")
    amostras = conjunto.amostras
    classes = [c for c in CLASSES if any(a.letra == c for a in amostras)]
    if len(classes) < 2:
        sys.exit(f"Preciso de amostras de pelo menos 2 classes (letras ou nenhum) em {args.amostras}")

    entradas = np.stack([a.entrada for a in amostras])
    rotulos = np.array([classes.index(a.letra) for a in amostras])

    tipo, dobras = montar_dobras(amostras)
    testadas, respostas = [], [np.empty((0, len(classes)))]
    for dobra in dobras:
        print(f"Avaliando sem {dobra.nome}...")
        rede = treinar_rede(entradas[dobra.treino], rotulos[dobra.treino], len(classes), args.epocas)
        testadas += dobra.teste
        respostas.append(probabilidades(rede, entradas[dobra.teste]))
    resultado = resumir(amostras, classes, tipo, testadas, np.concatenate(respostas))

    print("Treinando o modelo final com todas as amostras...")
    args.saida.mkdir(parents=True, exist_ok=True)
    exportar_onnx(treinar_rede(entradas, rotulos, len(classes), args.epocas), args.saida / "letras.onnx")

    hoje = datetime.date.today().isoformat()
    pessoas = {a.pessoa for a in amostras}
    metadados = {
        "classes": classes,  # na ordem das saídas do modelo
        "versaoDaNormalizacao": VERSAO_DA_NORMALIZACAO,
        "mediapipe": sorted(conjunto.versoes_do_mediapipe),
        "limiar": args.limiar,
        "epocas": args.epocas,
        "avaliacao": tipo,
        "media": resultado.media,
        # num conjunto público não dá para saber quantas pessoas há
        "pessoas": None if PESSOA_NAO_INFORMADA in pessoas else len(pessoas),
        "aviso": aviso_do_modelo(amostras, classes),
        "criadoEm": hoje,
    }
    texto_dos_metadados = json.dumps(metadados, ensure_ascii=False, indent=2) + "\n"
    (args.saida / "letras.json").write_text(texto_dos_metadados, encoding="utf-8")
    texto = relatorio(resultado, conjunto, classes, args.limiar, args.epocas, hoje)
    (args.saida / "relatorio.md").write_text(texto, encoding="utf-8")

    if metadados["aviso"]:
        print(f"ATENÇÃO: {metadados['aviso']}")
    print(f"Modelo, metadados e relatório salvos em {args.saida}")


if __name__ == "__main__":
    main()
