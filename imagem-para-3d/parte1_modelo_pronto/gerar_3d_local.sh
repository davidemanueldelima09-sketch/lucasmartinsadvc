#!/usr/bin/env bash
# Roda o TripoSR no seu próprio computador (Linux, ou Windows com WSL2).
# Requer: placa NVIDIA com 6 GB ou mais de VRAM, drivers CUDA, Python 3.10+ e git.
#
# Uso:  ./gerar_3d_local.sh minha_foto.jpg
set -euo pipefail

FOTO="$(realpath "${1:?Uso: ./gerar_3d_local.sh caminho/da/foto.jpg}")"
PASTA="$(dirname "$(realpath "$0")")/TripoSR"

if [ ! -d "$PASTA" ]; then
  git clone https://github.com/VAST-AI-Research/TripoSR.git "$PASTA"
  python3 -m venv "$PASTA/.venv"
  source "$PASTA/.venv/bin/activate"
  pip install --upgrade pip setuptools
  pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
  pip install -r "$PASTA/requirements.txt"
else
  source "$PASTA/.venv/bin/activate"
fi

cd "$PASTA"
python run.py "$FOTO" --output-dir saida/ --model-save-format glb --mc-resolution 256
echo "Pronto: $PASTA/saida/0/mesh.glb"
