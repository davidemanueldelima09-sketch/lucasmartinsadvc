"""Identidade NEXORA: gera símbolo, logotipo e variações em SVG (texto convertido em curvas).
Uso: python3 scripts/brand/build-logo.py  (requer fonttools + brotli)"""
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
import os

NAVY, SKY, PINK, WHITE, SKY_SOFT = "#0F2942", "#7CC4F2", "#FF168D", "#FFFFFF", "#E6F4FE"
OUT = "public/brand"
os.makedirs(OUT, exist_ok=True)

font = TTFont("node_modules/@fontsource-variable/sora/files/sora-latin-wght-normal.woff2")
font = instancer.instantiateVariableFont(font, {"wght": 680})
gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]

def glyph(ch):
    name = cmap[ord(ch)]
    return name, hmtx[name][0]

def bounds(name):
    bp = BoundsPen(gs); gs[name].draw(bp); return bp.bounds

def path(name, dx, base, scale):
    pen = SVGPathPen(gs, lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    gs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, dx, base)))
    return pen.getCommands()

# ---------- Símbolo (512×512) ----------
def symbol_inner(bg=NAVY, stem=WHITE, rounded=True, size=512):
    r = 118 if rounded else 0
    return f'''<defs><linearGradient id="nx-flow" x1="150" y1="150" x2="362" y2="362" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="{SKY}"/><stop offset="1" stop-color="{PINK}"/></linearGradient></defs>
<rect width="512" height="512" rx="{r}" fill="{bg}"/>
<path d="M150 150 L362 362" stroke="url(#nx-flow)" stroke-width="58" stroke-linecap="round"/>
<path d="M150 362 V150" stroke="{stem}" stroke-width="58" stroke-linecap="round"/>
<path d="M362 362 V150" stroke="{stem}" stroke-width="58" stroke-linecap="round"/>
<circle cx="362" cy="150" r="46" fill="{PINK}"/>'''

def symbol_svg(**kw):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{symbol_inner(**kw)}</svg>'

# ---------- Logotipo "NEXORA" com O em órbita ----------
CAP = 1000  # unidades de desenho por altura de maiúscula
def wordmark(color, track=95):
    n_name, _ = glyph("N")
    nb = bounds(n_name); cap_units = nb[3] - nb[1]
    s = CAP / cap_units
    i_b = bounds(cmap[ord("I")]); stem = (i_b[2] - i_b[0]) * s
    x, parts = 0.0, []
    for ch in "NEXORA":
        if ch == "O":
            o_name, o_adv = glyph("O"); ob = bounds(o_name)
            h = (ob[3] - ob[1]) * s; cx = x + ((ob[0] + ob[2]) / 2) * s; cy = CAP / 2
            rr = h / 2 - stem / 2
            parts.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{rr:.1f}" fill="none" stroke="{color}" stroke-width="{stem:.1f}"/>')
            parts.append(f'<circle cx="{cx + rr*0.7071:.1f}" cy="{cy - rr*0.7071:.1f}" r="{stem*0.78:.1f}" fill="{PINK}"/>')
            x += o_adv * s + track
            continue
        name, adv = glyph(ch)
        parts.append(f'<path d="{path(name, x, CAP, s)}" fill="{color}"/>')
        x += adv * s + track
    width = x - track
    return "".join(parts), width

def wordmark_svg(color):
    body, w = wordmark(color)
    pad = 60
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {w+2*pad:.0f} {CAP+2*pad}">{body}</svg>', w

def horizontal_svg(text_color, bg=None, negative=False):
    body, w = wordmark(text_color)
    # símbolo com altura 1.55× a maiúscula, centrado verticalmente; espaço = 0.42× altura do símbolo
    sym_h = CAP * 1.55; k = sym_h / 512; gap = sym_h * 0.42
    y0 = (CAP - sym_h) / 2
    total_w = sym_h + gap + w
    pad = 120
    vb_y = y0 - pad; vb_h = sym_h + 2 * pad
    bgrect = f'<rect x="{-pad}" y="{vb_y}" width="{total_w+2*pad:.0f}" height="{vb_h:.0f}" fill="{bg}"/>' if bg else ""
    inner = symbol_inner(bg=SKY_SOFT, stem=NAVY) if negative else symbol_inner()
    sym = f'<g transform="translate(0 {y0:.1f}) scale({k:.4f})">{inner}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {vb_y:.0f} {total_w+2*pad:.0f} {vb_h:.0f}">{bgrect}{sym}<g transform="translate({sym_h+gap:.1f} 0)">{body}</g></svg>'

def vertical_svg(text_color):
    body, w = wordmark(text_color)
    sym = 1900; k = sym / 512; gap = 360
    total_w = max(w, sym); pad = 160
    sx = (total_w - sym) / 2; wx = (total_w - w) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {total_w+2*pad:.0f} {sym+gap+CAP+2*pad:.0f}">'
            f'<g transform="translate({sx:.1f} 0) scale({k:.4f})">{symbol_inner()}</g>'
            f'<g transform="translate({wx:.1f} {sym+gap})">{body}</g></svg>')

files = {
    "nexora-simbolo.svg": symbol_svg(),
    "nexora-simbolo-claro.svg": symbol_svg(bg=SKY_SOFT, stem=NAVY),
    "nexora-logo.svg": horizontal_svg(NAVY),
    "nexora-logo-branco.svg": horizontal_svg(WHITE, negative=True),
    "nexora-logo-vertical.svg": vertical_svg(NAVY),
    "nexora-logotipo.svg": wordmark_svg(NAVY)[0],
    "nexora-logotipo-branco.svg": wordmark_svg(WHITE)[0],
}
for f, s in files.items():
    open(os.path.join(OUT, f), "w").write(s)
print("\n".join(files))
