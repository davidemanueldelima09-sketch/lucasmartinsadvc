# Imagem → 3D: kit para aprender e construir sua própria IA

O kit tem três partes:

| Parte | O que é | Precisa de |
|---|---|---|
| [`parte1_modelo_pronto/`](parte1_modelo_pronto) | Usa o **TripoSR** (modelo aberto profissional): você envia uma foto e recebe um `.glb` | Google Colab (grátis) ou uma placa NVIDIA |
| [`parte2_treinar_do_zero/`](parte2_treinar_do_zero) | Uma IA imagem → 3D **escrita e treinada por você**, do zero, em cerca de 300 linhas | Qualquer computador (CPU serve) |
| [`PLANO_DE_ESTUDOS.md`](PLANO_DE_ESTUDOS.md) | Roteiro de 6 a 9 meses, do Python básico até o seu próprio modelo | Tempo e dedicação |

---

## Parte 1: Gerar 3D a partir de uma foto agora

**Pelo Colab (recomendado, sem instalar nada):**
1. Acesse https://colab.research.google.com → *Arquivo → Fazer upload de notebook* → escolha `parte1_modelo_pronto/foto_para_3d_colab.ipynb`.
2. *Ambiente de execução → Alterar o tipo → GPU T4*.
3. Rode as células na ordem. Na etapa 3 você envia a foto; na etapa 5 o `mesh.glb` é baixado.

**No seu computador (Linux/WSL2 com placa NVIDIA de 6 GB ou mais):**
```bash
cd parte1_modelo_pronto
./gerar_3d_local.sh minha_foto.jpg
```

**Dicas para uma boa foto:** um objeto só, inteiro no quadro, boa luz, sem reflexos fortes e de um ângulo levemente de cima.

---

## Parte 2: Treinar a sua própria IA

```bash
cd parte2_treinar_do_zero
pip install -r requirements.txt
python treinar.py           # treina (no CPU leva de ~30 a 60 min; na GPU, minutos)
python gerar.py             # gera .glb de objetos de teste em saida/
```

### Como funciona (a mesma ideia do TripoSR, em miniatura)

```
 foto 64x64 ──► Encoder (CNN) ──► vetor z (256 números = "resumo" do objeto)
                                          │
 ponto (x,y,z) ─► codificação posicional ─┴─► Decoder (MLP) ──► "dentro" ou "fora"?

 Para gerar a malha: pergunta ao decoder sobre 96³ pontos → Marching Cubes → .glb
```

| Arquivo | Papel | Equivalente nos modelos grandes |
|---|---|---|
| `dados.py` | Cria objetos 3D aleatórios e "fotografa" cada um | Objaverse + renderização no Blender |
| `modelo.py` | Encoder + Decoder | DINO + Transformer + triplano (TripoSR) |
| `treinar.py` | Ciclo de treino e medição de qualidade (IoU) | O mesmo, só que com centenas de GPUs |
| `gerar.py` | Imagem → malha `.glb` | `run.py` do TripoSR |

### Resultado do teste feito ao montar este kit

RESULTADO_TREINO

> ⚠️ Esse modelo só conhece as 6 formas geométricas com que foi treinado. Com uma foto real, ele devolve a forma geométrica mais parecida. **Isso não é um defeito: é a lição mais importante da área.** A IA só sabe o que viu no treino, e é por isso que as empresas usam milhões de objetos 3D.

### Desafios para evoluir (em ordem de dificuldade)

1. Adicione novas formas em `dados.py` (pirâmide, prisma ou formas compostas com `min`/`max` de SDFs).
2. Faça a câmera variar de ângulo entre as fotos.
3. Faça o decoder prever também a **cor** de cada ponto.
4. Troque o vetor `z` por um **triplano**: o encoder gera 3 imagens de features (XY, XZ, YZ), e cada ponto busca suas features nelas. É o salto mais importante rumo ao TripoSR.
5. Troque a CNN por um **Vision Transformer**.
6. Troque as formas sintéticas por objetos reais do **Objaverse** renderizados no Blender.
