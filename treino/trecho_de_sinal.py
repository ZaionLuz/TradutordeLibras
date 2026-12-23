"""Recorta o sinal dentro da gravação e o transforma na entrada da rede.

Igual a app/src/vocabulario/trecho.ts: o teste de contrato compara os dois. Mudou aqui, mude lá e
suba a VERSAO_DO_TRECHO.
"""

import numpy as np

VERSAO_DO_TRECHO = 1
PASSOS = 32
POR_MAO = 43  # 20 pontos (x, y) em relação ao pulso, o pulso (x, y) e se a mão está à vista
VELOCIDADE = 1.5  # palmas por segundo: abaixo disso, a mão está parada
MINIMO_DA_MAO = 0.5  # palmas: a mão que se mexe menos que isto está em repouso
ALTURA = 0.5  # o sinal começa e termina a esta fração do caminho até o ponto mais alto
MINIMO_DE_QUADROS = 5
PONTAS = [4, 8, 12, 16, 20]


def _velocidades(maos, tempos, palma):
    """(quadro anterior, quadro, velocidade) de cada mão, entre quadros em que ela aparece."""
    for m in range(2):
        vistos = np.flatnonzero(~np.isnan(maos[:, m, 0, 0]))
        for a, b in zip(vistos, vistos[1:]):
            andou = np.linalg.norm(maos[b, m, PONTAS] - maos[a, m, PONTAS], axis=-1).mean()
            yield a, b, andou / palma / (tempos[b] - tempos[a])


def _aparar(maos, inicio, fim):
    """Tira a subida e a descida das mãos, que dependem de onde elas descansam."""
    alturas = maos[inicio : fim + 1, :, 0, 1]
    vistos = np.flatnonzero(~np.isnan(alturas).all(axis=1))
    y = np.nanmin(alturas[vistos], axis=1)  # y cresce para baixo: o menor é a mão mais alta
    topo = y.min()
    a = vistos[y <= topo + (y[0] - topo) * ALTURA][0]
    b = vistos[y <= topo + (y[-1] - topo) * ALTURA][-1]
    return (inicio + a, inicio + b) if b - a >= MINIMO_DE_QUADROS else (inicio, fim)


def limites(maos, tempos):
    """(primeiro quadro do sinal, último, tamanho da palma), ou None se nada se mexeu."""
    palmas = np.linalg.norm(maos[:, :, 9] - maos[:, :, 0], axis=-1)
    if np.isnan(palmas).all():
        return None
    palma = np.nanmedian(palmas)
    mexendo = [q for a, b, v in _velocidades(maos, tempos, palma) if v > VELOCIDADE for q in (a, b)]
    if not mexendo:
        return None
    return *_aparar(maos, min(mexendo), max(mexendo)), palma


def montar_entrada(maos, tempos):
    """maos: quadros x 2 (esquerda, direita) x 21 x 2, com x e y na mesma escala, y para baixo e NaN
    sem mão. tempos: em segundos. Devolve PASSOS x 86, ou None se nada se mexeu."""
    achados = limites(maos, tempos)
    if achados is None:
        return None
    inicio, fim, palma = achados

    alvo = np.linspace(tempos[inicio], tempos[fim], PASSOS)
    lidas = []
    for m in range(2):
        vistos = np.flatnonzero(~np.isnan(maos[:, m, 0, 0]))
        vistos = vistos[(vistos >= inicio) & (vistos <= fim)]
        pulsos = maos[vistos, m, 0]
        if len(vistos) < 2 or np.linalg.norm(pulsos.max(0) - pulsos.min(0)) / palma <= MINIMO_DA_MAO:
            lidas.append(None)
            continue
        quando = tempos[vistos]
        colunas = maos[vistos, m].reshape(len(vistos), 42).T
        pontos = np.stack([np.interp(alvo, quando, c) for c in colunas], axis=1).reshape(PASSOS, 21, 2)
        lidas.append((pontos, (alvo >= quando[0]) & (alvo <= quando[-1])))
    if not any(lidas):
        return None

    centro = np.mean([pontos[:, 0].mean(axis=0) for pontos, _ in filter(None, lidas)], axis=0)
    entrada = np.zeros((PASSOS, 2, POR_MAO))
    for m, lida in enumerate(lidas):
        if lida:
            pontos, a_vista = lida
            pulso = pontos[:, :1]
            entrada[:, m, :40] = ((pontos[:, 1:] - pulso) / palma).reshape(PASSOS, 40)
            entrada[:, m, 40:42] = (pontos[:, 0] - centro) / palma
            entrada[:, m, 42] = a_vista
    return entrada.reshape(PASSOS, 2 * POR_MAO).astype("float32")
