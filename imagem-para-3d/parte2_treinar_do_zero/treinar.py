"""
Treina o modelo imagem -> 3D com dados sintéticos.

    python treinar.py                 # ~5000 passos (CPU: ~30-60 min; GPU: poucos minutos)
    python treinar.py --passos 500    # teste rápido

O ciclo de treino é o mesmo de qualquer IA:
  1. pega um lote de exemplos (foto + pontos 3D rotulados dentro/fora)
  2. o modelo chuta "dentro ou fora" para cada ponto
  3. mede o erro (Binary Cross-Entropy) e ajusta os pesos (backpropagation)
"""
import argparse
import time

import numpy as np
import torch
import torch.nn.functional as F

from dados import lote
from modelo import ImagemPara3D


def para_tensor(imgs, pts, occs, dev):
    return (torch.from_numpy(imgs).permute(0, 3, 1, 2).to(dev),
            torch.from_numpy(pts).to(dev), torch.from_numpy(occs).to(dev))


@torch.no_grad()
def avaliar(modelo, val, dev):
    """IoU (Intersection over Union): quanto o volume previsto coincide com o real. 1.0 = perfeito."""
    modelo.eval()
    img, pts, occ = para_tensor(*val, dev)
    pred = (modelo(img, pts) > 0).float()
    inter = (pred * occ).sum(1)
    uniao = ((pred + occ) > 0).float().sum(1)
    modelo.train()
    return (inter / uniao.clamp(min=1)).mean().item()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--passos", type=int, default=5000)
    ap.add_argument("--lote", type=int, default=32)
    ap.add_argument("--lr", type=float, default=1e-3)
    ap.add_argument("--saida", default="modelo.pt")
    args = ap.parse_args()

    dev = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
    print(f"Dispositivo: {dev}")
    torch.manual_seed(0)
    rng = np.random.default_rng(0)
    val = lote(np.random.default_rng(12345), 64, 4096)  # conjunto fixo de validação (nunca usado no treino)

    modelo = ImagemPara3D().to(dev)
    print(f"Parâmetros: {sum(p.numel() for p in modelo.parameters()) / 1e6:.2f} milhões")
    opt = torch.optim.Adam(modelo.parameters(), lr=args.lr)
    agenda = torch.optim.lr_scheduler.CosineAnnealingLR(opt, args.passos)

    inicio = time.time()
    for passo in range(1, args.passos + 1):
        img, pts, occ = para_tensor(*lote(rng, args.lote), dev)
        perda = F.binary_cross_entropy_with_logits(modelo(img, pts), occ)
        opt.zero_grad()
        perda.backward()
        opt.step()
        agenda.step()

        if passo % 100 == 0 or passo == args.passos:
            iou = avaliar(modelo, val, dev)
            print(f"passo {passo:5d} | perda {perda.item():.4f} | IoU validação {iou:.3f} | {time.time() - inicio:.0f}s")
        if passo % 1000 == 0 or passo == args.passos:
            torch.save(modelo.state_dict(), args.saida)
    print(f"Modelo salvo em {args.saida}")


if __name__ == "__main__":
    main()
