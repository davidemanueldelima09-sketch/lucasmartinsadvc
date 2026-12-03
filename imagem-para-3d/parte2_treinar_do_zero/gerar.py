"""
Usa o modelo treinado: imagem -> arquivo .glb

    python gerar.py                       # gera 4 objetos de teste aleatórios
    python gerar.py --imagem foto.png     # usa uma imagem sua (ver aviso abaixo)

AVISO: este modelo só viu formas geométricas simples num fundo cinza.
Com uma foto real ele vai devolver "a forma geométrica mais parecida".
Isso é normal: um modelo só sabe o que viu no treino. É por isso que os
modelos grandes treinam com milhões de objetos.
"""
import argparse
import os

import numpy as np
import torch
import trimesh
from PIL import Image
from skimage.measure import marching_cubes

from dados import TAMANHO_IMAGEM, Objeto, renderizar
from modelo import ImagemPara3D


@torch.no_grad()
def imagem_para_malha(modelo, img, resolucao=64, dev="cpu"):
    z = modelo.encoder(torch.from_numpy(img).permute(2, 0, 1)[None].to(dev))
    s = torch.linspace(-1, 1, resolucao)
    grade = torch.stack(torch.meshgrid(s, s, s, indexing="ij"), -1).reshape(1, -1, 3).to(dev)
    logits = torch.cat([modelo.decoder(g, z) for g in grade.split(65536, dim=1)], 1)
    vol = torch.sigmoid(logits).reshape(resolucao, resolucao, resolucao).cpu().numpy()
    if vol.max() < 0.5 or vol.min() > 0.5:
        return None
    verts, faces, normais, _ = marching_cubes(vol, level=0.5)
    verts = verts / (resolucao - 1) * 2 - 1
    return trimesh.Trimesh(verts, faces[:, ::-1], vertex_normals=normais)


def carregar_imagem(caminho):
    img = Image.open(caminho).convert("RGBA").resize((TAMANHO_IMAGEM, TAMANHO_IMAGEM))
    a = np.asarray(img, dtype=np.float32) / 255.0
    return a[..., :3] * a[..., 3:] + 0.5 * (1 - a[..., 3:])  # fundo transparente -> cinza


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--modelo", default="modelo.pt")
    ap.add_argument("--imagem")
    ap.add_argument("--saida", default="saida")
    ap.add_argument("--n", type=int, default=4)
    ap.add_argument("--resolucao", type=int, default=96)
    args = ap.parse_args()

    modelo = ImagemPara3D()
    modelo.load_state_dict(torch.load(args.modelo, map_location="cpu"))
    modelo.eval()
    os.makedirs(args.saida, exist_ok=True)

    if args.imagem:
        entradas = [(os.path.splitext(os.path.basename(args.imagem))[0], carregar_imagem(args.imagem))]
    else:
        rng = np.random.default_rng(999)
        entradas = []
        for i in range(args.n):
            o = Objeto(rng)
            entradas.append((f"teste_{i}_{o.tipo}", renderizar(o)))

    for nome, img in entradas:
        Image.fromarray((img * 255).astype(np.uint8)).resize((256, 256), Image.NEAREST).save(f"{args.saida}/{nome}_entrada.png")
        malha = imagem_para_malha(modelo, img, args.resolucao)
        if malha is None:
            print(f"{nome}: o modelo não encontrou nenhum objeto")
            continue
        malha.export(f"{args.saida}/{nome}.glb")
        print(f"{nome}: {len(malha.vertices)} vértices -> {args.saida}/{nome}.glb")


if __name__ == "__main__":
    main()
