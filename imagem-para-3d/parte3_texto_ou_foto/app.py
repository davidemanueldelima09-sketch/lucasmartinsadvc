"""
App "Texto ou foto -> modelo 3D" (Gradio), usando o Hunyuan3D-2 da Tencent.

Três modos:
  1. TEXTO        -> gera uma imagem (SDXL-Turbo) -> transforma em 3D
  2. UMA FOTO     -> 3D (a frente fica fiel, o verso é "imaginado" pela IA)
  3. VÁRIAS FOTOS -> frente + lados + costas -> 3D bem mais fiel ao objeto real

Rodar (precisa de GPU NVIDIA e do repositório Hunyuan3D-2 instalado; veja o notebook):
    python app.py            # abre em http://localhost:7860
    python app.py --share    # gera também um link público temporário (útil no Colab)

A opção "Colorir (textura)" fica na tela: ligada = modelo colorido com as cores da imagem;
desligada = modelo branco.
"""
import argparse
import gc
import os
import time

import gradio as gr
import torch
import trimesh

ap = argparse.ArgumentParser()
ap.add_argument("--share", action="store_true")
ap.add_argument("--porta", type=int, default=7860)
ARGS = ap.parse_args()

DEV = "cuda"
PASTA_SAIDA = os.path.abspath("resultados")
os.makedirs(PASTA_SAIDA, exist_ok=True)

# Os modelos são carregados só quando usados pela primeira vez, e apenas um modelo
# de forma fica na GPU por vez, para caber numa GPU de 15 GB (Colab T4).
_cache = {}


def _liberar(*nomes):
    for n in nomes:
        _cache.pop(n, None)
    gc.collect()
    torch.cuda.empty_cache()


MODELOS_FORMA = {
    # (multivista, qualidade_maxima): (repositório, subpasta)
    (False, False): ("tencent/Hunyuan3D-2mini", "hunyuan3d-dit-v2-mini-turbo"),  # rápido, 0.6B
    (False, True): ("tencent/Hunyuan3D-2", "hunyuan3d-dit-v2-0"),                 # completo, 1.1B
    (True, False): ("tencent/Hunyuan3D-2mv", "hunyuan3d-dit-v2-mv-turbo"),
    (True, True): ("tencent/Hunyuan3D-2mv", "hunyuan3d-dit-v2-mv"),
}


def modelo_forma(multivista, qualidade):
    from hy3dgen.shapegen import Hunyuan3DDiTFlowMatchingPipeline
    chave = (multivista, qualidade)
    nome = f"forma_{chave}"
    if nome not in _cache:
        _liberar(*[k for k in _cache if k.startswith("forma_")])  # só um modelo de forma na GPU
        repo, sub = MODELOS_FORMA[chave]
        p = Hunyuan3DDiTFlowMatchingPipeline.from_pretrained(repo, subfolder=sub, use_safetensors=True, device=DEV)
        if not qualidade:
            p.enable_flashvdm()
        _cache[nome] = p
    return _cache[nome]


def removedor_fundo():
    if "rembg" not in _cache:
        from hy3dgen.rembg import BackgroundRemover
        _cache["rembg"] = BackgroundRemover()
    return _cache["rembg"]


def modelo_texto_imagem():
    if "t2i" not in _cache:
        from diffusers import AutoPipelineForText2Image
        p = AutoPipelineForText2Image.from_pretrained(
            "stabilityai/sdxl-turbo", torch_dtype=torch.float16, variant="fp16")
        p.enable_model_cpu_offload()  # fica na RAM e sobe para a GPU só durante o uso
        _cache["t2i"] = p
    return _cache["t2i"]


def modelo_textura():
    if "tex" not in _cache:
        try:
            from hy3dgen.texgen import Hunyuan3DPaintPipeline
        except Exception as e:
            raise gr.Error("Os módulos de textura não estão instalados. Rode a célula 2 do notebook "
                           "(\"Compilar os módulos de textura\") e reinicie o app. "
                           "Ou desligue \"Colorir\" para gerar o modelo branco.") from e
        p = Hunyuan3DPaintPipeline.from_pretrained("tencent/Hunyuan3D-2")
        p.enable_model_cpu_offload()
        _cache["tex"] = p
    return _cache["tex"]


def traduzir_para_ingles(texto):
    """O gerador de imagem entende inglês muito melhor. Tenta traduzir; se falhar, usa o original."""
    try:
        from deep_translator import GoogleTranslator
        return GoogleTranslator(source="auto", target="en").translate(texto)
    except Exception:
        return texto


def _preparar(img):
    """Remove o fundo da foto (o modelo espera o objeto isolado)."""
    if img is None:
        return None
    if img.mode == "RGBA" and img.getextrema()[3][0] < 255:
        return img  # já tem transparência
    return removedor_fundo()(img.convert("RGB"))


def _gerar_3d(entrada, imagem_textura, detalhe, semente, pintar, qualidade):
    from hy3dgen.shapegen import DegenerateFaceRemover, FaceReducer, FloaterRemover
    multivista = isinstance(entrada, dict)
    malha = modelo_forma(multivista, qualidade)(
        image=entrada,
        # modelos "turbo" precisam de poucos passos; os completos usam 50 (mais lento e mais fiel)
        num_inference_steps=50 if qualidade else 5,
        guidance_scale=7.5,
        octree_resolution=int(detalhe),
        num_chunks=20000,
        generator=torch.manual_seed(int(semente)),
        output_type="trimesh",
    )[0]
    malha = FloaterRemover()(malha)
    malha = DegenerateFaceRemover()(malha)
    malha = FaceReducer()(malha)
    if pintar:
        # Em GPUs menores (como a T4 do Colab), tira o modelo de forma da GPU para caber o de textura.
        if torch.cuda.get_device_properties(0).total_memory < 20 * 1024**3:
            _liberar(*[k for k in _cache if k.startswith("forma_")])
        try:
            malha = modelo_textura()(malha, image=imagem_textura)
        except torch.cuda.OutOfMemoryError:
            _liberar("tex")
            raise gr.Error("Faltou memória na GPU para colorir. Desligue \"Qualidade máxima\", "
                           "diminua o nível de detalhe ou use uma GPU maior (L4 ou A100).")
    else:
        # Sem textura: modelo inteiramente branco.
        malha.visual = trimesh.visual.ColorVisuals(malha, vertex_colors=[255, 255, 255, 255])
    caminho = os.path.join(PASTA_SAIDA, f"modelo_{int(time.time())}.glb")
    malha.export(caminho)
    return caminho


# ------------------------------------------------------------------ ações dos botões
def de_texto(descricao, detalhe, semente, pintar, qualidade):
    if not descricao or not descricao.strip():
        raise gr.Error("Escreva o que você quer criar.")
    em_ingles = traduzir_para_ingles(descricao.strip())
    prompt = (f"{em_ingles}, a single object, full view, centered, isolated on a plain white background, "
              "3d render, studio lighting, high detail")
    imagem = modelo_texto_imagem()(prompt=prompt, num_inference_steps=4, guidance_scale=0.0,
                                   width=512, height=512,
                                   generator=torch.manual_seed(int(semente))).images[0]
    img = _preparar(imagem)
    return imagem, _gerar_3d(img, img, detalhe, semente, pintar, qualidade), f"Texto usado: {em_ingles}"


def de_foto(foto, detalhe, semente, pintar, qualidade):
    if foto is None:
        raise gr.Error("Envie uma foto.")
    img = _preparar(foto)
    return img, _gerar_3d(img, img, detalhe, semente, pintar, qualidade)


def de_varias_fotos(frente, esquerda, costas, direita, detalhe, semente, pintar, qualidade):
    if frente is None:
        raise gr.Error("A foto de FRENTE é obrigatória.")
    vistas = {k: _preparar(v) for k, v in
              {"front": frente, "left": esquerda, "back": costas, "right": direita}.items() if v is not None}
    if len(vistas) < 2:
        raise gr.Error("Envie pelo menos a frente e mais um ângulo.")
    return _gerar_3d(vistas, vistas["front"], detalhe, semente, pintar, qualidade)


# ------------------------------------------------------------------ interface
with gr.Blocks(title="Texto ou foto → 3D") as app:
    gr.Markdown("# Texto ou foto → modelo 3D\nO resultado é um arquivo `.glb` que abre no Blender, no Windows, em jogos e em sites.")
    with gr.Row():
        with gr.Column():
            detalhe = gr.Slider(196, 512, value=380, step=4, label="Nível de detalhe da malha")
            qualidade = gr.Checkbox(value=False, label="Qualidade máxima (modelo completo, 50 passos: mais fiel e cerca de 5x mais lento)")
            semente = gr.Number(value=1234, precision=0, label="Semente (troque para obter variações)")
            pintar = gr.Checkbox(value=True, label="🎨 Colorir (textura): ligado = cores da imagem; "
                                                   "desligado = modelo branco")
    with gr.Tabs():
        with gr.Tab("✍️ Texto"):
            txt = gr.Textbox(label="Descreva o objeto", lines=2,
                             placeholder="Ex.: uma cadeira de madeira estilo escandinavo com almofada verde")
            btn_t = gr.Button("Criar 3D", variant="primary")
            with gr.Row():
                img_t = gr.Image(label="Imagem gerada", type="pil")
                m_t = gr.Model3D(label="Modelo 3D")
            info_t = gr.Markdown()
            btn_t.click(de_texto, [txt, detalhe, semente, pintar, qualidade], [img_t, m_t, info_t])
        with gr.Tab("📷 Uma foto"):
            foto = gr.Image(label="Foto do objeto", type="pil")
            btn_f = gr.Button("Criar 3D", variant="primary")
            with gr.Row():
                img_f = gr.Image(label="Sem fundo", type="pil")
                m_f = gr.Model3D(label="Modelo 3D")
            btn_f.click(de_foto, [foto, detalhe, semente, pintar, qualidade], [img_f, m_f])
        with gr.Tab("📸 Várias fotos (mais fiel)"):
            gr.Markdown("Fotografe o objeto de **frente**, da **esquerda**, de **costas** e da **direita**, "
                        "na mesma distância e altura. Quanto mais ângulos, mais fiel fica o resultado.")
            with gr.Row():
                fr = gr.Image(label="Frente (obrigatória)", type="pil")
                es = gr.Image(label="Esquerda", type="pil")
                co = gr.Image(label="Costas", type="pil")
                di = gr.Image(label="Direita", type="pil")
            btn_m = gr.Button("Criar 3D", variant="primary")
            m_m = gr.Model3D(label="Modelo 3D")
            btn_m.click(de_varias_fotos, [fr, es, co, di, detalhe, semente, pintar, qualidade], [m_m])

if __name__ == "__main__":
    app.queue().launch(server_name="0.0.0.0", server_port=ARGS.porta, share=ARGS.share)
