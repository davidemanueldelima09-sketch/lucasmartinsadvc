# Imagem → 3D: kit para aprender e construir sua própria IA

O kit tem três partes:

| Parte | O que é | Precisa de |
|---|---|---|
| [`parte1_modelo_pronto/`](parte1_modelo_pronto) | Usa o **TripoSR** (modelo aberto profissional): você envia uma foto e recebe um `.glb` | Google Colab (grátis) ou uma placa NVIDIA |
| [`parte2_treinar_do_zero/`](parte2_treinar_do_zero) | Uma IA imagem → 3D **escrita e treinada por você**, do zero, em cerca de 300 linhas | Qualquer computador (CPU serve) |
| [`parte3_texto_ou_foto/`](parte3_texto_ou_foto) | **App completo:** escreva o que quer *ou* envie uma ou várias fotos e receba o 3D (Hunyuan3D-2) | Google Colab com GPU |
| [`PLANO_DE_ESTUDOS.md`](PLANO_DE_ESTUDOS.md) | Roteiro de 6 a 9 meses, do Python básico até o seu próprio modelo | Tempo e dedicação |

---

## Parte 3: App texto ou foto → 3D

1. Abra direto no Colab: https://colab.research.google.com/github/davidemanueldelima09-sketch/lucasmartinsadvc/blob/claude/youthful-carson-6aj1qh/imagem-para-3d/parte3_texto_ou_foto/texto_ou_foto_para_3d_colab.ipynb
2. Ligue a GPU, toque no **▶** da única célula e autorize o Google Drive. No fim aparece um link `gradio.live`.
   - 1ª vez: de 15 a 25 minutos. Próximas vezes: de 3 a 6 minutos, porque os modelos e a peça compilada ficam guardados no Drive (`app_3d_cache`, cerca de 20 GB).
3. No app, escolha uma aba:
   - **✍️ Texto:** "uma cadeira de madeira com almofada verde". O app traduz para o inglês, gera uma imagem com o SDXL-Turbo e transforma a imagem em 3D.
   - **📷 Uma foto:** o fundo é removido e o modelo gera o 3D.
   - **📸 Várias fotos:** frente, esquerda, costas e direita. **É o modo mais fiel ao objeto real.**
4. Opção **🎨 Colorir (textura)**, já ligada por padrão: o modelo sai com as cores da imagem. Desligada, o modelo sai **branco** (e mais rápido).

### Ele cria "exatamente igual"?

| Modo | Fidelidade |
|---|---|
| Texto | Cria **algo que combina** com a descrição. Cada semente dá uma versão diferente; gere algumas e escolha. |
| Uma foto | A **frente** fica bem parecida. O verso e as partes escondidas são **inventados** pela IA, de forma coerente, mas não idêntica ao objeto real. |
| Várias fotos | **Bem mais fiel**, porque a IA vê todos os lados. É o melhor modo para reproduzir um objeto que existe. |
| Precisão milimétrica | Nenhuma dessas IAs serve para isso. Use **fotogrametria**: de 50 a 200 fotos ao redor do objeto no RealityScan, Polycam ou Meshroom. |

**Licença:** os pesos do Hunyuan3D-2 têm licença própria da Tencent, com restrições (inclusive de território e de uso comercial). Leia-a antes de vender algo feito com ele. Para uso comercial sem essas restrições, o **TRELLIS** (Microsoft, licença MIT) e o **TripoSR** (MIT, parte 1) são alternativas.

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

Treino de 1.500 passos num CPU de 4 núcleos (cerca de 21 minutos):

| Passo | Perda | IoU na validação |
|---|---|---|
| 100 | 0,40 | 0,00 |
| 500 | 0,20 | 0,38 |
| 1.000 | 0,19 | 0,47 |
| 1.500 | 0,17 | 0,53 |

O modelo aprendeu: a IoU saiu de 0 (não sabia nada) para 0,53, e as malhas geradas saem fechadas e no tamanho certo. Com os 5.000 passos padrão (o ideal é numa GPU), o resultado melhora mais.

> ⚠️ Esse modelo só conhece as 6 formas geométricas com que foi treinado. Com uma foto real, ele devolve a forma geométrica mais parecida. **Isso não é um defeito: é a lição mais importante da área.** A IA só sabe o que viu no treino, e é por isso que as empresas usam milhões de objetos 3D.

### Desafios para evoluir (em ordem de dificuldade)

1. Adicione novas formas em `dados.py` (pirâmide, prisma ou formas compostas com `min`/`max` de SDFs).
2. Faça a câmera variar de ângulo entre as fotos.
3. Faça o decoder prever também a **cor** de cada ponto.
4. Troque o vetor `z` por um **triplano**: o encoder gera 3 imagens de features (XY, XZ, YZ), e cada ponto busca suas features nelas. É o salto mais importante rumo ao TripoSR.
5. Troque a CNN por um **Vision Transformer**.
6. Troque as formas sintéticas por objetos reais do **Objaverse** renderizados no Blender.
