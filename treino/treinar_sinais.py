"""Treina a rede dos sinais, avalia por pessoa e exporta para ONNX.

Uso (dentro de treino/):  .venv/Scripts/python treinar_sinais.py

As regras foram escritas antes dos resultados: entra no app o sinal com 80% de acerto na média e 50%
com cada pessoa, sempre medido em quem a rede não viu. São 64 treinos pequenos, feitos em paralelo.
"""

import argparse
import datetime
import json
from concurrent.futures import ProcessPoolExecutor
from itertools import combinations
from pathlib import Path

import numpy as np
import torch
from torch import nn

from conjunto_uece import QUADROS_POR_SEGUNDO, carregar
from trecho_de_sinal import PASSOS, POR_MAO, VERSAO_DO_TRECHO, montar_entrada
from treinar import exportar_onnx

PASTA = Path(__file__).resolve().parent
OUTRO = "outro"  # sinais que a rede vê só para aprender a recusar
EPOCAS = 40
LOTE = 64
SEMENTE = 0
CORTE_MEDIO = 0.8
CORTE_POR_PESSOA = 0.5
# o menor limiar que aceita no máximo esta parte dos sinais desconhecidos
DESCONHECIDOS_ACEITOS = 0.1
LIMIARES = np.round(np.arange(0.5, 0.96, 0.05), 2)
FONTE = {
    "nome": "LIBRAS-EQT-UECE",
    "endereco": "https://doi.org/10.5281/zenodo.21398895",
    "licenca": "CC BY-NC 4.0",
}


class Rede(nn.Module):
    def __init__(self, quantas_classes, canais=64):
        super().__init__()
        self.tempo = nn.Sequential(
            nn.Conv1d(2 * POR_MAO, canais, 3, padding=1),
            nn.BatchNorm1d(canais),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Conv1d(canais, canais, 3, padding=1),
            nn.BatchNorm1d(canais),
            nn.ReLU(),
            nn.MaxPool1d(2),
            nn.Conv1d(canais, 2 * canais, 3, padding=1),
            nn.BatchNorm1d(2 * canais),
            nn.ReLU(),
            nn.MaxPool1d(2),
        )
        self.saida = nn.Sequential(nn.Dropout(0.4), nn.Linear(PASSOS // 4 * 2 * canais, quantas_classes))

    def forward(self, entrada):
        return self.saida(self.tempo(entrada.transpose(1, 2)).flatten(1))


def espelhar(entradas):
    """Troca as mãos de lado e inverte o x: o sinal feito por quem usa a outra mão."""
    trocadas = entradas.reshape(-1, PASSOS, 2, POR_MAO).flip(2)
    trocadas[..., 0:42:2] *= -1
    return trocadas.reshape(-1, PASSOS, 2 * POR_MAO)


def variar(entradas, gerador):
    """Metade espelhada; todas com um pouco de giro, tamanho, começo, fim e tremor ao acaso."""
    n = len(entradas)
    acaso = lambda *forma: torch.rand(*forma, generator=gerador)
    entradas = torch.where((acaso(n) < 0.5)[:, None, None], espelhar(entradas), entradas)

    maos = entradas.reshape(n, PASSOS, 2, POR_MAO).clone()
    angulo, tamanho = (acaso(n) - 0.5) * 0.5, 1 + (acaso(n) - 0.5) * 0.3
    cosseno, seno = ((f(angulo) * tamanho)[:, None, None, None] for f in (torch.cos, torch.sin))
    x, y = maos[..., 0:42:2].clone(), maos[..., 1:42:2].clone()
    maos[..., 0:42:2], maos[..., 1:42:2] = cosseno * x - seno * y, seno * x + cosseno * y
    entradas = maos.reshape(n, PASSOS, 2 * POR_MAO)

    ultimo = PASSOS - 1
    comeco, fim = acaso(n) * 4, ultimo - acaso(n) * 4
    onde = comeco[:, None] + (fim - comeco)[:, None] * torch.linspace(0, 1, PASSOS)
    antes = onde.long().clamp(max=ultimo - 1)
    parte = (onde - antes)[..., None]
    pegar = lambda passo: entradas.gather(1, passo[..., None].expand(-1, -1, 2 * POR_MAO))
    entradas = pegar(antes) * (1 - parte) + pegar(antes + 1) * parte
    return entradas + torch.randn(entradas.shape, generator=gerador) * 0.03 * (entradas != 0)


def treinar_rede(entradas, rotulos, quantas_classes, epocas=EPOCAS):
    torch.set_num_threads(1)
    torch.manual_seed(SEMENTE)
    gerador = torch.Generator().manual_seed(SEMENTE)
    rede = Rede(quantas_classes)
    entradas, rotulos = torch.as_tensor(entradas), torch.as_tensor(rotulos)
    otimizador = torch.optim.AdamW(rede.parameters(), weight_decay=1e-2)
    lotes = len(entradas) // LOTE  # o resto fica para a próxima época
    ritmo = torch.optim.lr_scheduler.OneCycleLR(otimizador, 4e-3, total_steps=epocas * lotes)
    rede.train()
    for _ in range(epocas):
        for lote in torch.randperm(len(entradas), generator=gerador).split(LOTE)[:lotes]:
            otimizador.zero_grad()
            notas = rede(variar(entradas[lote], gerador))
            nn.functional.cross_entropy(notas, rotulos[lote], label_smoothing=0.05).backward()
            otimizador.step()
            ritmo.step()
    return rede.eval()


def responder(rede, entradas):
    with torch.no_grad():
        return torch.softmax(rede(torch.as_tensor(entradas)), dim=1).numpy()


def aprovados(sinais, pessoas, acertou):
    """Os sinais que passam nos dois cortes, em ordem alfabética."""
    lista = []
    for sinal in sorted(set(sinais)):
        por_pessoa = [acertou[(sinais == sinal) & (pessoas == p)].mean() for p in set(pessoas[sinais == sinal])]
        if acertou[sinais == sinal].mean() >= CORTE_MEDIO and min(por_pessoa) >= CORTE_POR_PESSOA:
            lista.append(sinal)
    return lista


def dividir_reprovados(sinais, escolhidos):
    """Metade ensina a recusar; a outra metade a rede nunca vê, e serve para medir os enganos."""
    reprovados = sorted(set(sinais) - set(escolhidos))
    return reprovados[::2], reprovados[1::2]


def escolher_limiar(certas, respostas, classes):
    """`certas`: o sinal, ou None para um sinal desconhecido."""
    desconhecidos = np.array([c is None for c in certas])
    for limiar in LIMIARES:
        aceitas = respostas_aceitas(respostas, classes, limiar)
        if np.mean([a is not None for a in aceitas[desconhecidos]]) <= DESCONHECIDOS_ACEITOS:
            break
    return float(limiar)


def respostas_aceitas(respostas, classes, limiar):
    maiores = respostas.argmax(axis=1)
    confiancas = respostas.max(axis=1)
    return np.array(
        [classes[k] if c >= limiar and classes[k] != OUTRO else None for k, c in zip(maiores, confiancas)],
        dtype=object,
    )


# ---- os treinos, um por processo ----

_dados = {}


def _preparar(dados):
    _dados.update(dados)


def _treinar(fora, escolhidos, para_recusar):
    """Treina sem as pessoas de `fora` e responde por todas as gravações, em cada versão da entrada."""
    classes = list(escolhidos) + ([OUTRO] if para_recusar else [])
    indice = {s: k for k, s in enumerate(escolhidos)} | {s: len(escolhidos) for s in para_recusar}
    usar = [
        i
        for i, (sinal, pessoa) in enumerate(zip(_dados["sinais"], _dados["pessoas"]))
        if sinal in indice and pessoa not in fora and _dados["recortou"][i]
    ]
    rotulos = np.array([indice[_dados["sinais"][i]] for i in usar])
    rede = treinar_rede(_dados["entradas"][usar], rotulos, len(classes))
    respostas = {nome: responder(rede, _dados[nome]) for nome in ("entradas", "metade", "espelho")}
    # sem recorte não há resposta: conta como erro
    respostas["entradas"][~_dados["recortou"]] = 0
    return classes, respostas, rede.state_dict()


def preparar_dados(gravacoes):
    def todas(passo):
        lista = [
            montar_entrada(g.pontos[::passo], np.arange(len(g.pontos))[::passo] / QUADROS_POR_SEGUNDO)
            for g in gravacoes
        ]
        vazia = np.zeros((PASSOS, 2 * POR_MAO), "float32")
        return np.stack([vazia if e is None else e for e in lista]), np.array([e is not None for e in lista])

    entradas, recortou = todas(1)
    return {
        "sinais": np.array([g.sinal for g in gravacoes]),
        "pessoas": np.array([g.pessoa for g in gravacoes]),
        "sessoes": np.array([g.sessao for g in gravacoes]),
        "entradas": entradas,
        "recortou": recortou,
        "metade": todas(2)[0],
        "espelho": espelhar(torch.as_tensor(entradas)).numpy(),
    }


def avaliar(dados, executor):
    sinais, pessoas = dados["sinais"], dados["pessoas"]
    todos, gente = sorted(set(sinais)), sorted(set(pessoas))
    fila = lambda pedidos: {p: executor.submit(_treinar, *p) for p in pedidos}

    # 1. todos os sinais, sem uma pessoa e sem cada par de pessoas
    sem_um = fila([((p,), tuple(todos), ()) for p in gente])
    sem_dois = fila([(par, tuple(todos), ()) for par in combinations(gente, 2)])

    def acertos(pedidos):
        """`pedidos`: pessoa testada -> treino que não a viu. Junta os acertos de todas."""
        certo = np.zeros(len(sinais), bool)
        for pessoa, futuro in pedidos.items():
            classes, respostas, _ = futuro.result()
            dela = pessoas == pessoa
            certo[dela] = np.array(classes)[respostas["entradas"][dela].argmax(1)] == sinais[dela]
            certo[dela & ~dados["recortou"]] = False
        return certo

    acertou = acertos({f[0]: v for (f, _, _), v in sem_um.items()})
    finais = aprovados(sinais, pessoas, acertou)

    # 2. a escolha dos sinais e do limiar é refeita sem olhar a pessoa testada
    escolhas = {}
    for p in gente:
        outros = pessoas != p
        futuros = {q: sem_dois[(tuple(sorted((p, q))), tuple(todos), ())] for q in gente if q != p}
        escolhas[p] = aprovados(sinais[outros], pessoas[outros], acertos(futuros)[outros])
    escolhas["final"] = finais

    pedidos = {}
    for p, escolhidos in escolhas.items():
        ensina, _ = dividir_reprovados(todos, escolhidos)
        for q in gente:
            if q != p:
                fora = (q,) if p == "final" else tuple(sorted((p, q)))
                pedidos[p, q] = executor.submit(_treinar, fora, tuple(escolhidos), tuple(ensina))
        if p != "final":
            pedidos[p, p] = executor.submit(_treinar, (p,), tuple(escolhidos), tuple(ensina))

    def separar(escolhidos, pessoa):
        """Gravações da pessoa que servem de teste: sinais escolhidos e sinais que a rede nunca viu."""
        _, nunca_vistos = dividir_reprovados(todos, escolhidos)
        usar = np.flatnonzero((pessoas == pessoa) & np.isin(sinais, list(escolhidos) + nunca_vistos))
        return usar, np.array([sinais[i] if sinais[i] in escolhidos else None for i in usar], dtype=object)

    limiares, provas = {}, []
    for p, escolhidos in escolhas.items():
        partes = []
        for q in gente:
            if q != p:
                usar, certas = separar(escolhidos, q)
                classes, respostas, _ = pedidos[p, q].result()
                partes.append((certas, respostas["entradas"][usar]))
        limiares[p] = escolher_limiar(
            np.concatenate([c for c, _ in partes]), np.concatenate([r for _, r in partes]), classes
        )
        if p == "final":
            continue
        usar, certas = separar(escolhidos, p)
        classes, respostas, _ = pedidos[p, p].result()
        for nome, valores in respostas.items():
            aceitas = respostas_aceitas(valores[usar], classes, limiares[p])
            mais_provaveis = np.array(classes, dtype=object)[valores[usar].argmax(1)]
            provas += [(nome, p, c, a, m) for c, a, m in zip(certas, aceitas, mais_provaveis)]

    # os treinos do conjunto final que não viram cada pessoa: servem para testar o app
    sem_cada_um = {q: pedidos["final", q].result() for q in gente}
    return acertou, escolhas, limiares, provas, sem_cada_um


def contar(provas, versao, pessoa=None):
    linhas = [x for x in provas if x[0] == versao and pessoa in (None, x[1])]
    conhecidos = [x for x in linhas if x[2] is not None]
    desconhecidos = [x for x in linhas if x[2] is None]
    parte = lambda lista, regra: sum(map(regra, lista)) / len(lista)
    return {
        "gravacoes": len(conhecidos),
        "maisProvavelCerto": parte(conhecidos, lambda x: x[4] == x[2]),
        "certos": parte(conhecidos, lambda x: x[3] == x[2]),
        "trocados": parte(conhecidos, lambda x: x[3] not in (None, x[2])),
        "semResposta": parte(conhecidos, lambda x: x[3] is None),
        "desconhecidos": len(desconhecidos),
        "desconhecidosAceitos": parte(desconhecidos, lambda x: x[3] is not None),
    }


def relatorio(dados, acertou, escolhas, limiares, provas):
    pc = lambda v: f"{100 * v:.1f}%".replace(".", ",")
    sinais, pessoas = dados["sinais"], dados["pessoas"]
    gente = sorted(set(pessoas))
    linhas = [
        "# Resultado do treino dos sinais",
        "",
        f"Dados: {FONTE['nome']} ({FONTE['licenca']}). {len(sinais)} gravações de {len(gente)} pessoas; "
        "cada sinal foi gravado por 5 delas. Quem é testado nunca aparece no treino.",
        "",
        "## Com a escolha dos sinais refeita sem ver a pessoa testada",
        "",
        "| entrada | mais provável é o certo | escrito certo | escrito errado | sem resposta | desconhecidos aceitos |",
        "|---|---|---|---|---|---|",
    ]
    nomes = {"entradas": "como gravada", "metade": "metade dos quadros", "espelho": "mãos espelhadas"}
    grupos = [(n, contar(provas, v)) for v, n in nomes.items()]
    grupos += [(f"pessoa {p}, {len(escolhas[p])} sinais, limiar {limiares[p]}", contar(provas, "entradas", p)) for p in gente]
    linhas += [
        f"| {n} | {pc(c['maisProvavelCerto'])} | {pc(c['certos'])} | {pc(c['trocados'])} | {pc(c['semResposta'])} | {pc(c['desconhecidosAceitos'])} |"
        for n, c in grupos
    ]
    linhas += [
        "",
        f"## Os {len(set(sinais))} sinais, todos no mesmo modelo",
        "",
        f"Média: {pc(acertou.mean())}. Entram no app os que têm {pc(CORTE_MEDIO)} na média e {pc(CORTE_POR_PESSOA)} com cada pessoa.",
        "",
        "| sinal | acerto | " + " | ".join(gente) + " | no app |",
        "|---" * (len(gente) + 3) + "|",
    ]
    for sinal in sorted(set(sinais), key=lambda s: (-acertou[sinais == s].mean(), s)):
        dele = sinais == sinal
        por_pessoa = [pc(acertou[dele & (pessoas == p)].mean()) if (dele & (pessoas == p)).any() else "—" for p in gente]
        linhas.append(
            f"| {sinal} | {pc(acertou[dele].mean())} | {' | '.join(por_pessoa)} | {'sim' if sinal in escolhas['final'] else 'não'} |"
        )
    return "\n".join(linhas) + "\n"


def main(argumentos=None):
    opcoes = argparse.ArgumentParser(description="Treina a rede dos sinais.")
    opcoes.add_argument("--dados", type=Path, default=PASTA.parent / "dados" / "publico" / "uece" / "Landmarks.zip")
    opcoes.add_argument("--saida", type=Path, default=PASTA / "saida")
    opcoes.add_argument("--processos", type=int, default=4)
    args = opcoes.parse_args(argumentos)

    dados = preparar_dados(carregar(args.dados))
    args.saida.mkdir(parents=True, exist_ok=True)
    provas_do_app = args.saida / "sinais-sem-cada-pessoa"
    provas_do_app.mkdir(exist_ok=True)
    with ProcessPoolExecutor(args.processos, initializer=_preparar, initargs=(dados,)) as executor:
        acertou, escolhas, limiares, provas, sem_cada_um = avaliar(dados, executor)
        finais = escolhas["final"]
        texto = relatorio(dados, acertou, escolhas, limiares, provas)
        (args.saida / "relatorio-sinais.md").write_text(texto, encoding="utf-8")
        print(texto.split("## Os ")[0])
        if not finais:
            print("Nenhum sinal passou no corte: nada foi exportado.")
            return
        # o modelo do app: todas as pessoas, e todos os reprovados para aprender a recusar
        reprovados = tuple(sorted(set(dados["sinais"]) - set(finais)))
        classes, _, pesos = executor.submit(_treinar, (), tuple(finais), reprovados).result()

    for nome, valores in [(args.saida / "sinais.onnx", pesos)] + [
        (provas_do_app / f"{p}.onnx", v[2]) for p, v in sem_cada_um.items()
    ]:
        rede = Rede(len(classes))
        rede.load_state_dict(valores)
        exportar_onnx(rede.eval(), nome, forma=(1, PASSOS, 2 * POR_MAO), entrada="trecho")
    metadados = {
        "classes": classes,
        "limiar": limiares["final"],
        "versaoDoTrecho": VERSAO_DO_TRECHO,
        "pessoas": len(set(dados["pessoas"])),
        "medido": contar(provas, "entradas"),
        "fonte": FONTE,
        "criadoEm": datetime.date.today().isoformat(),
    }
    (args.saida / "sinais.json").write_text(json.dumps(metadados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(finais)} sinais no app: {', '.join(finais)}")


if __name__ == "__main__":
    main()
