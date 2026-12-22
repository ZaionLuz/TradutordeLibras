"""Normalização dos pontos da mão.

Precisa dar o mesmo resultado que app/src/modelo/normalizar.ts:
os dois testam os casos de fixtures/normalizacao.json.
"""

import numpy as np

# Mude quando a conta mudar: um modelo treinado só vale para a mesma versão.
VERSAO_DA_NORMALIZACAO = 1

PULSO = 0
BASE_DO_DEDO_MEDIO = 9


def normalizar(pontos, largura, altura, mao):
    """Transforma os 21 pontos (x, y, z) nos 63 números que o modelo recebe."""
    pontos = np.asarray(pontos, dtype=np.float64)
    if pontos.shape != (21, 3):
        raise ValueError(f"esperados 21 pontos com x, y e z; recebido {pontos.shape}")
    if mao not in ("direita", "esquerda"):
        raise ValueError(f"mão desconhecida: {mao!r}")

    # pixels (z na mesma escala de x) e pulso na origem
    relativos = (pontos - pontos[PULSO]) * (largura, altura, largura)
    if mao == "esquerda":
        relativos[:, 0] = -relativos[:, 0]
    # escala da mão: distância do pulso à base do dedo médio
    escala = np.linalg.norm(relativos[BASE_DO_DEDO_MEDIO]) or 1.0
    return (relativos / escala).reshape(-1)
