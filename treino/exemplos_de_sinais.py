"""Separa uma gravação de cada sinal, para o app mostrar como se faz.

Uso, depois de treinar_sinais.py (dentro de treino/):  .venv/Scripts/python exemplos_de_sinais.py

Só pontos: as mãos, a linha dos ombros e um círculo no lugar da cabeça. O rosto fica de fora. Com
--gravacoes, grava também as mãos de todas as gravações de teste, para app/scripts/medir-sinais.mjs.
"""

import argparse
import io
import json
import zipfile
from pathlib import Path

import numpy as np
import onnxruntime

from conjunto_uece import PROPORCAO, QUADROS_POR_SEGUNDO, carregar
from treinar_sinais import OUTRO, PASTA, dividir_reprovados
from trecho_de_sinal import limites, montar_entrada

PASSO = 2  # 15 quadros por segundo bastam para ver o movimento
FOLGA = 8  # quadros a mais em cada ponta, para ver as mãos chegarem e saírem


def corpo(bruto):
    """318 números por quadro: 56 pontos do rosto (x, y, z), 6 do corpo (x, y, z, à vista) e as mãos."""
    escala = [PROPORCAO, 1]
    rosto = bruto[:, :168].reshape(-1, 56, 3)[..., :2]
    rosto = np.median(rosto[np.abs(rosto).sum(axis=(1, 2)) > 0], axis=0) * escala
    ombros = np.median(bruto[:, 168:192].reshape(-1, 6, 4)[:, :2, :2], axis=0) * escala
    return ombros, rosto.mean(axis=0), np.linalg.norm(rosto - rosto.mean(axis=0), axis=1).max()


def ligar(mao):
    """Completa com retas os quadros em que a mão some por um instante."""
    vistos = np.flatnonzero(~np.isnan(mao[:, 0, 0]))
    if len(vistos) < 2:
        return mao
    colunas = mao.reshape(len(mao), 42)
    cheia = np.stack([np.interp(np.arange(len(mao)), vistos, c[vistos]) for c in colunas.T], axis=1)
    cheia[: vistos[0]] = cheia[vistos[-1] + 1 :] = np.nan
    return cheia.reshape(mao.shape)


def exemplo(pontos, bruto):
    """Medidas em centésimos da distância entre os ombros, a partir do meio deles."""
    ombros, cabeca, raio = corpo(bruto)
    meio, largura = ombros.mean(axis=0), np.linalg.norm(ombros[0] - ombros[1])
    medir = lambda p: np.round((p - meio) / largura * 100).astype(int).tolist()
    maos = np.stack([ligar(pontos[:, m]) for m in range(2)], axis=1)
    inicio, fim, _ = limites(pontos, np.arange(len(pontos)) / QUADROS_POR_SEGUNDO)
    quadros = maos[max(inicio - FOLGA, 0) : fim + FOLGA + 1 : PASSO]
    return {
        "fps": QUADROS_POR_SEGUNDO / PASSO,
        "ombros": medir(ombros),
        "cabeca": [*medir(cabeca), int(round(raio / largura * 100))],
        "quadros": [[None if np.isnan(m[0, 0]) else np.ravel(medir(m)).tolist() for m in q] for q in quadros],
    }


def main(argumentos=None):
    opcoes = argparse.ArgumentParser(description="Separa os exemplos dos sinais para o app.")
    opcoes.add_argument("--dados", type=Path, default=PASTA.parent / "dados" / "publico" / "uece" / "Landmarks.zip")
    opcoes.add_argument("--saida", type=Path, default=PASTA / "saida")
    opcoes.add_argument("--gravacoes", type=Path, help="pasta para as gravações de teste do app")
    args = opcoes.parse_args(argumentos)

    classes = json.loads((args.saida / "sinais.json").read_text(encoding="utf-8"))["classes"]
    sinais = [c for c in classes if c != OUTRO]
    gravacoes = carregar(args.dados)
    redes = {p: onnxruntime.InferenceSession(str(args.saida / "sinais-sem-cada-pessoa" / f"{p}.onnx")) for p in "ABCDEF"}

    def nota(g):
        """Quanto a rede que não viu a pessoa confia no sinal certo, e que parte das mãos foi vista."""
        entrada = montar_entrada(g.pontos, np.arange(len(g.pontos)) / QUADROS_POR_SEGUNDO)
        if entrada is None:
            return 0
        saida = redes[g.pessoa].run(None, {"trecho": entrada[None]})[0][0]
        usadas = [m for m in range(2) if entrada.reshape(32, 2, 43)[:, m].any()]
        faltas = max(np.isnan(g.pontos[:, m, 0, 0])[slice(*_de_ate(g.pontos[:, m]))].mean() for m in usadas)
        return float(saida[classes.index(g.sinal)] - 2 * faltas)

    exemplos = {}
    with zipfile.ZipFile(args.dados) as arquivo:
        for sinal in sinais:
            melhor = max((g for g in gravacoes if g.sinal == sinal), key=nota)
            completo = melhor.arquivo.replace("(Hand Landmarks)", "(Landmarks)")
            bruto = np.load(io.BytesIO(arquivo.read(completo)), allow_pickle=False)
            exemplos[sinal] = exemplo(melhor.pontos, bruto)
    destino = args.saida / "exemplos.json"
    destino.write_text(json.dumps(exemplos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(exemplos)} exemplos, {destino.stat().st_size // 1024} KB")

    if args.gravacoes:
        args.gravacoes.mkdir(parents=True, exist_ok=True)
        _, nunca_vistos = dividir_reprovados([g.sinal for g in gravacoes], sinais)
        teste = [g for g in gravacoes if g.sinal in sinais or g.sinal in nunca_vistos]
        indice = [{"sinal": g.sinal, "conhecido": g.sinal in sinais, "pessoa": g.pessoa, "quadros": len(g.pontos)} for g in teste]
        (args.gravacoes / "indice.json").write_text(json.dumps(indice, ensure_ascii=False), encoding="utf-8")
        np.concatenate([g.pontos for g in teste]).astype("<f4").tofile(args.gravacoes / "pontos.bin")
        print(f"{len(teste)} gravações para o app em {args.gravacoes}")


def _de_ate(mao):
    vistos = np.flatnonzero(~np.isnan(mao[:, 0, 0]))
    return vistos[0], vistos[-1] + 1


if __name__ == "__main__":
    main()
