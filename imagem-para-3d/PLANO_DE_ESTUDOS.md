# Plano de estudos: do zero até criar sua própria IA de imagem → 3D

São cerca de 6 a 9 meses estudando de 10 a 15 horas por semana. Cada fase tem um **projeto de entrega**: só passe para a próxima quando ele funcionar.

---

## Fase 0: Fundamentos de programação (3 a 4 semanas)

**Objetivo:** escrever Python com conforto e usar o terminal.

- Python: funções, classes, listas, dicionários, ambientes virtuais (`venv`) e `pip`
- NumPy: arrays, *broadcasting*, operações vetorizadas
- Git e GitHub, terminal Linux básico
- Google Colab, onde você usa GPU de graça

**Materiais**
- Curso em Vídeo (Gustavo Guanabara), Python mundos 1 a 3, em português e gratuito
- "Python Numpy Tutorial" do curso CS231n de Stanford

**Entrega:** um script que lê uma imagem com Pillow e aplica filtros usando só NumPy.

---

## Fase 1: Matemática essencial (3 a 4 semanas, em paralelo com a fase 2)

Você não precisa de faculdade de matemática, mas precisa destes tópicos:

- **Álgebra linear:** vetores, matrizes, produto escalar, multiplicação de matrizes, rotações
- **Cálculo:** derivada, regra da cadeia, gradiente (a base de como a IA aprende)
- **Probabilidade:** distribuição normal, média e variância

**Materiais**
- 3Blue1Brown, séries "Essência da Álgebra Linear" e "Essência do Cálculo" (YouTube, com legendas em português)
- Khan Academy em português

**Entrega:** implementar a rotação de um cubo 3D com matrizes em NumPy e desenhar o resultado com matplotlib.

---

## Fase 2: Deep learning (6 a 8 semanas)

**Objetivo:** entender e treinar redes neurais em PyTorch.

- Neurônio, camadas, função de ativação, função de perda (*loss*)
- *Backpropagation* e otimizadores (SGD, Adam)
- Redes convolucionais (CNNs) para imagens
- Overfitting, validação, *batch norm*, *learning rate*
- **Transformers e atenção**, que estão em todos os modelos 3D modernos

**Materiais**
- Andrej Karpathy, "Neural Networks: Zero to Hero" (YouTube), **o melhor material que existe**
- fast.ai, "Practical Deep Learning for Coders" (gratuito)
- Documentação do PyTorch: "Learn the Basics"

**Entrega:** treinar uma CNN que classifica imagens do CIFAR-10 com mais de 80% de acerto.

---

## Fase 3: Computação gráfica 3D (4 semanas)

**Objetivo:** entender como o 3D é representado e desenhado na tela.

- Malhas (vértices e faces), formatos `.obj` e `.glb`
- Câmeras: matrizes intrínseca e extrínseca, projeção
- Renderização: *rasterização* e *ray tracing*
- **Representações implícitas:** SDF (*signed distance function*) e *occupancy*
- Marching Cubes, que transforma uma grade de valores em malha
- Blender básico, para abrir, olhar e renderizar objetos

**Materiais**
- "Ray Tracing in One Weekend" (gratuito online)
- Inigo Quilez, artigos sobre SDF (iquilezles.org)
- Bibliotecas `trimesh` e `open3d` em Python

**Entrega:** ler e entender o `dados.py` da **parte 2** deste projeto, depois adicionar uma forma nova (uma pirâmide, por exemplo).

---

## Fase 4: Representações neurais 3D (4 a 6 semanas)

**Objetivo:** entender os artigos que criaram a área. Leia nesta ordem:

| # | Artigo | O que ensina |
|---|---|---|
| 1 | **Occupancy Networks** (2019) | Rede que responde "este ponto está dentro?": é a parte 2 deste projeto |
| 2 | **NeRF** (2020) | Cena 3D como rede neural + renderização volumétrica |
| 3 | **3D Gaussian Splatting** (2023) | Alternativa rápida ao NeRF |
| 4 | **EG3D** (2022) | O **triplano**, usado pelo TripoSR |

**Materiais**
- Vídeos do canal "Yannic Kilcher" e da série "Two Minute Papers"
- Biblioteca `nerfstudio`: treine um NeRF com fotos do seu celular

**Entrega:** treinar um NeRF ou um Gaussian Splatting de um objeto da sua casa usando o nerfstudio.

---

## Fase 5: Modelos generativos (4 a 6 semanas)

**Objetivo:** entender difusão, a tecnologia por trás do Stable Diffusion e dos modelos 3D de ponta.

- Autoencoders e VAEs (espaço latente)
- Modelos de difusão: adicionar ruído e aprender a remover
- *Classifier-free guidance* e condicionamento por imagem e texto
- Hugging Face `diffusers`

**Artigos:** DDPM (2020), Latent Diffusion / Stable Diffusion (2022)

**Entrega:** treinar uma difusão pequena que gera dígitos do MNIST.

---

## Fase 6: Imagem → 3D de verdade (6 a 8 semanas)

Leia e **rode o código** de cada um:

| # | Artigo / código | Abordagem |
|---|---|---|
| 1 | **DreamFusion** (2022) | Otimiza um NeRF usando um modelo de difusão 2D como "professor" (SDS) |
| 2 | **Zero-1-to-3** (2023) | Difusão que gera a foto de outro ângulo |
| 3 | **LRM** (2023) | Transformer que gera um triplano direto da foto |
| 4 | **TripoSR** (2024) | LRM aberto e otimizado: **é a parte 1 deste projeto** |
| 5 | **InstantMesh** (2024) | Multivistas + reconstrução |
| 6 | **TRELLIS** (2024) / **Hunyuan3D-2** (2025) | Difusão em latente 3D, o estado da arte aberto |

**Entregas**
1. Rodar o notebook da parte 1 com 10 fotos diferentes e anotar onde o modelo falha.
2. Melhorar o modelo da parte 2 (veja os desafios no README).
3. Ler `tsr/models/` no repositório do TripoSR e desenhar o fluxo de dados num papel.

---

## Fase 7: Seu próprio modelo (contínuo)

1. **Escolha um nicho** (móveis, calçados, personagens, joias, peças industriais...). Um nicho bem feito vence um modelo genérico mediano.
2. **Monte um dataset:** Objaverse filtrado por categoria, modelos 3D comprados ou licenciados, ou escaneados por você. Renderize no Blender com script Python (de 20 a 50 ângulos por objeto).
3. **Faça *fine-tune*** do TripoSR ou do InstantMesh no seu nicho, com GPU alugada (RunPod, Vast.ai ou Lambda; uma A100 custa de 1 a 2 dólares por hora).
4. **Avalie** com Chamfer Distance, IoU e F-Score em objetos que o modelo nunca viu.
5. **Produto:** API (FastAPI) + site com upload + visualizador `<model-viewer>`.

---

## Custos de referência

| Etapa | Custo aproximado |
|---|---|
| Fases 0 a 5 | Grátis (Colab gratuito) |
| Rodar modelos prontos | Grátis (Colab) até R$ 60/mês (Colab Pro) |
| *Fine-tune* num nicho | De US$ 50 a US$ 1.000 em GPU alugada |
| Modelo do zero, nível comercial | De US$ 100 mil a vários milhões, além de dados e equipe |

## Comunidades

- Hugging Face (modelos, *Spaces* e fórum)
- Discords da Stability AI e do nerfstudio
- r/MachineLearning e r/computervision
- Papers with Code: categoria "Single-View 3D Reconstruction"
