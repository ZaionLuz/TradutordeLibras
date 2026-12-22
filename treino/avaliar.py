"""Como o modelo é avaliado: divisão entre treino e teste, métricas e relatório."""

from dataclasses import dataclass

import numpy as np

from dados import CLASSES

LIMIARES_DA_TABELA = (0.5, 0.6, 0.7, 0.8, 0.9, 0.95)

COMO_FOI_AVALIADO = {
    "por pessoa": "Avaliação por pessoa: cada pessoa é testada por um modelo treinado só com as outras.",
    "por gravação": "Avaliação por gravação: cada gravação é testada por um modelo que não a viu. "
    "A pessoa é a mesma no treino e no teste.",
    "sem dados": "Não deu para avaliar: é preciso que uma mesma letra tenha 2 gravações (ou 2 pessoas).",
}


@dataclass
class Dobra:
    nome: str
    treino: list  # índices das amostras
    teste: list


@dataclass
class Resultado:
    tipo: str  # "por pessoa", "por gravação" ou "sem dados"
    matriz: np.ndarray  # linha: letra certa; coluna: letra respondida
    por_letra: dict  # letra -> acurácia, ou None se não foi testada
    por_pessoa: dict
    media: float | None  # média das letras testadas
    limiares: list  # (limiar, fração aceita, acerto nas aceitas)


def montar_dobras(amostras):
    """Deixa uma pessoa de fora por vez. Com uma pessoa só, deixa uma gravação de cada letra."""
    pessoas = sorted({a.pessoa for a in amostras})
    if len(pessoas) > 1:
        tipo = "por pessoa"
        grupos = {p: [i for i, a in enumerate(amostras) if a.pessoa == p] for p in pessoas}
    else:
        tipo = "por gravação"
        gravacoes = {}  # letra -> códigos das gravações, na ordem em que aparecem
        for a in amostras:
            codigos = gravacoes.setdefault(a.letra, [])
            if a.gravacao not in codigos:
                codigos.append(a.gravacao)
        grupos = {}
        for i, a in enumerate(amostras):
            codigos = gravacoes[a.letra]
            if len(codigos) > 1:  # letra com uma gravação só fica sempre no treino
                grupos.setdefault(f"gravação {codigos.index(a.gravacao) + 1}", []).append(i)

    dobras = []
    for nome, grupo in grupos.items():
        fora = set(grupo)
        treino = [i for i in range(len(amostras)) if i not in fora]
        no_treino = {amostras[i].letra for i in treino}
        teste = [i for i in grupo if amostras[i].letra in no_treino]
        if teste and len(no_treino) > 1:
            dobras.append(Dobra(nome, treino, teste))
    return (tipo, dobras) if dobras else ("sem dados", [])


def resumir(amostras, classes, tipo, testadas, probabilidades):
    """probabilidades: uma linha por amostra testada, na ordem de `testadas`."""
    testadas = list(testadas)
    indice = {letra: k for k, letra in enumerate(classes)}
    certas = np.array([indice[amostras[i].letra] for i in testadas], dtype=int)
    respostas = probabilidades.argmax(axis=1)
    acertou = respostas == certas

    matriz = np.zeros((len(classes), len(classes)), dtype=int)
    np.add.at(matriz, (certas, respostas), 1)
    por_letra = {
        letra: float(matriz[k, k] / matriz[k].sum()) if matriz[k].sum() else None
        for letra, k in indice.items()
    }
    pessoas = np.array([amostras[i].pessoa for i in testadas])
    por_pessoa = {p: float(acertou[pessoas == p].mean()) for p in sorted(set(pessoas.tolist()))}
    avaliadas = [v for v in por_letra.values() if v is not None]

    confianca = probabilidades.max(axis=1)
    limiares = []
    for limiar in LIMIARES_DA_TABELA:
        aceitas = confianca >= limiar
        fracao = float(aceitas.mean()) if testadas else 0.0
        acerto = float(acertou[aceitas].mean()) if aceitas.any() else None
        limiares.append((limiar, fracao, acerto))

    media = float(np.mean(avaliadas)) if avaliadas else None
    return Resultado(tipo, matriz, por_letra, por_pessoa, media, limiares)


def aviso_de_uma_pessoa(amostras):
    if len({a.pessoa for a in amostras}) == 1:
        return (
            "Todas as amostras são de uma pessoa só: este resultado não prova que "
            "funciona com outras pessoas."
        )
    return None


def _porcento(valor):
    return "—" if valor is None else f"{100 * valor:.1f}%".replace(".", ",")


def _virgula(numero):
    return str(numero).replace(".", ",")


def _gravacoes(amostras):
    return len({(a.pessoa, a.gravacao) for a in amostras})


def _motivo(da_letra, varias_pessoas):
    if varias_pessoas and len({a.pessoa for a in da_letra}) == 1:
        return "só 1 pessoa gravou"
    if not varias_pessoas and _gravacoes(da_letra) == 1:
        return "só 1 gravação"
    return "faltam dados"


def relatorio(resultado, conjunto, classes, limiar, epocas, data):
    amostras = conjunto.amostras
    pessoas = {a.pessoa for a in amostras}
    linhas = [
        "# Resultado do treino",
        "",
        f"- Data: {data}",
        f"- Pessoas: {len(pessoas)}",
        f"- Gravações: {_gravacoes(amostras)}",
        f"- Amostras: {len(amostras)}",
        f"- Amostras repetidas ignoradas: {conjunto.repetidas}",
        f"- MediaPipe: {', '.join(sorted(conjunto.versoes_do_mediapipe))}",
        f"- Épocas de treino: {epocas}",
        "",
    ]
    if aviso := aviso_de_uma_pessoa(amostras):
        linhas += [f"> **Atenção:** {aviso}", ""]
    linhas += [COMO_FOI_AVALIADO[resultado.tipo], "", "## Acurácia por letra", ""]
    linhas += ["| letra | acurácia | amostras | gravações | pessoas |", "|---|---|---|---|---|"]
    for letra in classes:
        da_letra = [a for a in amostras if a.letra == letra]
        acuracia = resultado.por_letra[letra]
        if acuracia is None:
            texto = f"não avaliável ({_motivo(da_letra, len(pessoas) > 1)})"
        else:
            texto = _porcento(acuracia)
        quem = len({a.pessoa for a in da_letra})
        linhas.append(f"| {letra} | {texto} | {len(da_letra)} | {_gravacoes(da_letra)} | {quem} |")
    if resultado.media is not None:
        avaliadas = sum(v is not None for v in resultado.por_letra.values())
        linhas += [
            "",
            f"Média das letras avaliadas: {_porcento(resultado.media)} ({avaliadas} de {len(classes)}).",
        ]
    if faltando := [c for c in CLASSES if c not in classes]:
        linhas += ["", f"Sem nenhuma amostra: {', '.join(faltando)}."]

    if resultado.tipo == "por pessoa":
        linhas += ["", "## Acurácia por pessoa", "", "| pessoa | acurácia |", "|---|---|"]
        linhas += [f"| {p} | {_porcento(v)} |" for p, v in resultado.por_pessoa.items()]

    if resultado.tipo != "sem dados":
        linhas += [
            "",
            "## Matriz de confusão",
            "",
            "Cada linha é a letra certa; cada coluna, a letra que o modelo respondeu. Os números são amostras.",
            "",
            "| | " + " | ".join(classes) + " |",
            "|---" * (len(classes) + 1) + "|",
        ]
        linhas += [
            f"| **{letra}** | " + " | ".join(str(n) for n in linha) + " |"
            for letra, linha in zip(classes, resultado.matriz)
        ]
        linhas += ["", "## Confiança", "", "| limiar | amostras aceitas | acerto nas aceitas |", "|---|---|---|"]
        linhas += [
            f"| {_virgula(t)} | {_porcento(fracao)} | {_porcento(acerto)} |"
            for t, fracao, acerto in resultado.limiares
        ]
        linhas += [
            "",
            f"Limiar gravado no modelo: {_virgula(limiar)}. Se ele foi escolhido olhando esta tabela, "
            "o acerto fica otimista.",
            "",
            "O modelo exportado é treinado com todas as amostras. Os números acima vêm de outros "
            "modelos, cada um testado no que não viu.",
        ]
    return "\n".join(linhas) + "\n"
