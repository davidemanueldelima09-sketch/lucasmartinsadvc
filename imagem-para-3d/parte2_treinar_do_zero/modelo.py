"""
Modelo imagem -> 3D, versão mínima da arquitetura "LRM / Occupancy Network".

    foto --[Encoder CNN]--> vetor latente z (o "resumo" do objeto)
    (x, y, z_ponto) + z --[Decoder MLP]--> probabilidade do ponto estar DENTRO

Para obter a malha, perguntamos ao decoder sobre uma grade de pontos 3D e
rodamos Marching Cubes. O TripoSR faz a mesma coisa, mas com um Transformer
no lugar da CNN e um "triplano" no lugar do vetor z.
"""
import torch
import torch.nn as nn


class Encoder(nn.Module):
    def __init__(self, dim_latente=256):
        super().__init__()
        def bloco(a, b):
            return nn.Sequential(nn.Conv2d(a, b, 3, 2, 1), nn.BatchNorm2d(b), nn.ReLU(),
                                 nn.Conv2d(b, b, 3, 1, 1), nn.BatchNorm2d(b), nn.ReLU())
        self.conv = nn.Sequential(bloco(3, 32), bloco(32, 64), bloco(64, 128), bloco(128, 256))  # 64 -> 4
        self.fc = nn.Linear(256 * 4 * 4, dim_latente)

    def forward(self, img):  # img: (B,3,64,64) em [0,1]
        return self.fc(self.conv(img * 2 - 1).flatten(1))


def codificacao_posicional(x, n_freq=6):
    """Senos e cossenos em várias frequências: ajuda a rede a desenhar detalhes finos (truque do NeRF)."""
    freqs = 2.0 ** torch.arange(n_freq, device=x.device) * torch.pi
    xf = x[..., None] * freqs  # (..., 3, F)
    return torch.cat([x, torch.sin(xf).flatten(-2), torch.cos(xf).flatten(-2)], dim=-1)


class Decoder(nn.Module):
    def __init__(self, dim_latente=256, oculto=256, n_freq=6):
        super().__init__()
        self.n_freq = n_freq
        entrada = 3 + 3 * 2 * n_freq + dim_latente
        self.mlp = nn.Sequential(
            nn.Linear(entrada, oculto), nn.ReLU(),
            nn.Linear(oculto, oculto), nn.ReLU(),
            nn.Linear(oculto, oculto), nn.ReLU(),
            nn.Linear(oculto, oculto), nn.ReLU(),
            nn.Linear(oculto, 1),
        )

    def forward(self, pontos, z):  # pontos (B,N,3), z (B,D) -> logits (B,N)
        z = z[:, None, :].expand(-1, pontos.shape[1], -1)
        return self.mlp(torch.cat([codificacao_posicional(pontos, self.n_freq), z], -1)).squeeze(-1)


class ImagemPara3D(nn.Module):
    def __init__(self, dim_latente=256):
        super().__init__()
        self.encoder = Encoder(dim_latente)
        self.decoder = Decoder(dim_latente)

    def forward(self, img, pontos):
        return self.decoder(pontos, self.encoder(img))
