"""
Gerador de dados sintéticos: objetos 3D + a "foto" de cada um.

É a mesma ideia que as empresas usam com o Objaverse (milhões de objetos 3D
renderizados no Blender), só que em miniatura:
  - cada objeto é uma forma geométrica definida por uma SDF
    (Signed Distance Function: distância até a superfície; negativa = dentro);
  - a "foto" é gerada por sphere tracing (um renderizador simples);
  - os "rótulos" são pontos 3D marcados como dentro (1) ou fora (0) do objeto.

Como tudo é gerado na hora, os dados são infinitos e não ocupam disco.
"""
import numpy as np

TAMANHO_IMAGEM = 64
FORMAS = ["esfera", "cubo", "cilindro", "cone", "toro", "capsula"]


# ---------------------------------------------------------------- SDFs básicas
def _sdf_forma(tipo, p, a, b, c):
    """p: (N,3) pontos no sistema do objeto. a, b, c: parâmetros de tamanho."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    if tipo == "esfera":
        return np.linalg.norm(p, axis=1) - a
    if tipo == "cubo":
        q = np.abs(p) - np.array([a, b, c])
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0)
    if tipo == "cilindro":
        d = np.stack([np.hypot(x, z) - a, np.abs(y) - b], axis=1)
        return np.minimum(d.max(axis=1), 0) + np.linalg.norm(np.maximum(d, 0), axis=1)
    if tipo == "cone":
        # cone com base de raio a em y=-b e ponta em y=+b (aproximação de SDF)
        h = 2 * b
        t = np.clip((b - y) / h, 0, 1)  # 0 na ponta, 1 na base
        r = np.hypot(x, z)
        lado = (r - a * t) * (h / np.hypot(h, a))
        return np.maximum(lado, np.abs(y) - b)
    if tipo == "toro":
        q = np.stack([np.hypot(x, z) - a, y], axis=1)
        return np.linalg.norm(q, axis=1) - b
    if tipo == "capsula":
        yc = np.clip(y, -b, b)
        return np.linalg.norm(p - np.stack([np.zeros_like(y), yc, np.zeros_like(y)], 1), axis=1) - a
    raise ValueError(tipo)


def _rotacao_aleatoria(rng):
    q = rng.normal(size=4)
    q /= np.linalg.norm(q)
    w, x, y, z = q
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ])


class Objeto:
    """Uma forma aleatória com tamanho, rotação e cor aleatórios."""

    def __init__(self, rng):
        self.tipo = FORMAS[rng.integers(len(FORMAS))]
        u = lambda lo, hi: rng.uniform(lo, hi)
        self.params = {
            "esfera": (u(0.4, 0.75), 0, 0),
            "cubo": (u(0.25, 0.6), u(0.25, 0.6), u(0.25, 0.6)),
            "cilindro": (u(0.2, 0.5), u(0.3, 0.65), 0),
            "cone": (u(0.3, 0.6), u(0.35, 0.65), 0),
            "toro": (u(0.35, 0.55), u(0.1, 0.22), 0),
            "capsula": (u(0.15, 0.35), u(0.2, 0.45), 0),
        }[self.tipo]
        self.R = _rotacao_aleatoria(rng)
        self.cor = rng.uniform(0.3, 1.0, size=3)

    def sdf(self, pontos):
        # leva os pontos do mundo para o sistema do objeto (rotação inversa)
        return _sdf_forma(self.tipo, pontos @ self.R, *self.params)


# ---------------------------------------------------------------- renderizador
# Câmera ortográfica fixa, olhando de cima e de lado (como uma foto de produto).
_ELEV, _AZIM = np.radians(25), np.radians(35)
_DIR = -np.array([np.cos(_ELEV) * np.sin(_AZIM), np.sin(_ELEV), np.cos(_ELEV) * np.cos(_AZIM)])
_DIREITA = np.cross(_DIR, [0, 1, 0]); _DIREITA /= np.linalg.norm(_DIREITA)
_CIMA = np.cross(_DIREITA, _DIR)
_LUZ = np.array([0.5, 0.8, 0.6]); _LUZ /= np.linalg.norm(_LUZ)


def renderizar(obj, tamanho=TAMANHO_IMAGEM, passos=48):
    """Sphere tracing: anda por cada raio na distância que a SDF permite até bater."""
    s = np.linspace(-1.1, 1.1, tamanho)
    gx, gy = np.meshgrid(s, -s)
    origens = (gx.reshape(-1, 1) * _DIREITA + gy.reshape(-1, 1) * _CIMA) - 2.5 * _DIR
    t = np.zeros(len(origens))
    for _ in range(passos):
        d = obj.sdf(origens + t[:, None] * _DIR)
        t += d
    p = origens + t[:, None] * _DIR
    acertou = np.abs(obj.sdf(p)) < 1e-2
    # normal = gradiente da SDF (diferenças finitas)
    e = 1e-3
    n = np.stack([obj.sdf(p + e * v) - obj.sdf(p - e * v) for v in np.eye(3)], axis=1)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    luz = 0.25 + 0.75 * np.clip(n @ _LUZ, 0, 1)
    img = np.full((len(p), 3), 0.5)  # fundo cinza (o TripoSR também usa 0.5)
    img[acertou] = luz[acertou, None] * obj.cor
    return img.reshape(tamanho, tamanho, 3).astype(np.float32)


def amostrar_pontos(obj, rng, n=2048):
    """Metade dos pontos espalhados no cubo, metade perto da superfície."""
    uni = rng.uniform(-1, 1, size=(n * 4, 3))
    d = obj.sdf(uni)
    perto = uni[np.argsort(np.abs(d))[: n // 2]] + rng.normal(scale=0.03, size=(n // 2, 3))
    pts = np.concatenate([uni[: n // 2], perto]).astype(np.float32)
    occ = (obj.sdf(pts) < 0).astype(np.float32)
    return pts, occ


def lote(rng, tamanho_lote=32, n_pontos=2048):
    imgs, pts, occs = [], [], []
    for _ in range(tamanho_lote):
        o = Objeto(rng)
        imgs.append(renderizar(o))
        p, oc = amostrar_pontos(o, rng, n_pontos)
        pts.append(p); occs.append(oc)
    return np.stack(imgs), np.stack(pts), np.stack(occs)
