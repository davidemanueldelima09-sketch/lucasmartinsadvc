/** Exporta PNGs da identidade NEXORA e a folha de apresentação. Uso: node scripts/brand/render.mjs */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const B = "public/brand";
const svg = (f) => readFileSync(`${B}/${f}`, "utf8");
const font = (p) => `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${p}`).toString("base64")}`;
const sym = svg("nexora-simbolo.svg");
const symFlat = sym.replace('rx="118"', 'rx="0"');

const shots = [
  ["nexora-logo.png", 2400, 640, `<body style="margin:0;background:transparent;display:grid;place-items:center;height:100vh">${svg("nexora-logo.svg").replace("<svg ", '<svg style="width:2300px" ')}</body>`, true],
  ["nexora-logo-branco.png", 2400, 640, `<body style="margin:0;background:transparent;display:grid;place-items:center;height:100vh">${svg("nexora-logo-branco.svg").replace("<svg ", '<svg style="width:2300px" ')}</body>`, true],
  ["nexora-simbolo-1024.png", 1024, 1024, `<body style="margin:0;background:transparent">${sym.replace("<svg ", '<svg style="width:1024px;height:1024px;display:block" ')}</body>`, true],
  ["nexora-instagram-perfil.png", 1080, 1080, `<body style="margin:0">${symFlat.replace("<svg ", '<svg style="width:1080px;height:1080px;display:block" ')}</body>`, false],
];

const sheet = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Sora;src:url(${font("sora/files/sora-latin-wght-normal.woff2")});font-weight:100 900}
@font-face{font-family:Jakarta;src:url(${font("plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2")});font-weight:200 800}
@font-face{font-family:Fraunces;src:url(${font("fraunces/files/fraunces-latin-wght-italic.woff2")});font-style:italic;font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:2400px;font-family:Jakarta;color:#0F2942;background:#F7FBFF;padding:110px}
h1{font-family:Sora;font-size:30px;letter-spacing:.3em;font-weight:600;color:#FF168D}
.big{margin-top:24px;font-family:Sora;font-weight:800;font-size:96px;letter-spacing:-.04em;line-height:1}
.big em{font-family:Fraunces;font-weight:600;color:#FF168D}
.lead{margin-top:22px;font-size:30px;color:#0F2942aa;max-width:1500px;line-height:1.45}
.grid{display:grid;grid-template-columns:repeat(12,1fr);gap:28px;margin-top:70px}
.c{border-radius:40px;display:grid;place-items:center;min-height:420px;position:relative;overflow:hidden}
.c small{position:absolute;left:34px;bottom:28px;font-size:20px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;opacity:.55}
.w{background:#fff;box-shadow:0 30px 80px -50px #1C6EA4}.n{background:#0F2942;color:#fff}.s{background:linear-gradient(135deg,#CBE8FB,#E6F4FE)}.p{background:#FF168D;color:#fff}
.sw{display:flex;gap:28px;margin-top:28px}.sw div{flex:1;border-radius:32px;height:220px;padding:28px;display:flex;flex-direction:column;justify-content:flex-end;font-size:24px;font-weight:600}
.sw b{font-family:Sora;font-size:34px}
.type{display:grid;grid-template-columns:1fr 1fr 1fr;gap:28px;margin-top:28px}.type div{background:#fff;border-radius:32px;padding:40px;box-shadow:0 30px 80px -50px #1C6EA4}
.type span{font-size:20px;letter-spacing:.16em;text-transform:uppercase;opacity:.5;font-weight:700}.type p{margin-top:14px;font-size:64px}
.app{display:flex;gap:40px;align-items:flex-end}
</style></head><body>
<h1>IDENTIDADE VISUAL</h1>
<div class="big">NEXORA — <em>tudo conectado.</em></div>
<p class="lead">O “N” liga dois pontos: um traço que sai do azul e chega ao rosa, com o ponto de destino destacado. No logotipo, o “O” vira uma órbita — os módulos girando em volta da empresa.</p>
<div class="grid">
  <div class="c w" style="grid-column:span 8">${svg("nexora-logo.svg").replace("<svg ", '<svg style="width:1150px" ')}<small>Logo principal</small></div>
  <div class="c n" style="grid-column:span 4">${sym.replace("<svg ", '<svg style="width:300px" ')}<small>Símbolo</small></div>
  <div class="c n" style="grid-column:span 6">${svg("nexora-logo-branco.svg").replace("<svg ", '<svg style="width:820px" ')}<small>Versão negativa</small></div>
  <div class="c s" style="grid-column:span 6">${svg("nexora-logo.svg").replace("<svg ", '<svg style="width:820px" ')}<small>Sobre azul bebê</small></div>
  <div class="c w" style="grid-column:span 4;min-height:560px">${svg("nexora-logo-vertical.svg").replace("<svg ", '<svg style="width:330px" ')}<small>Vertical</small></div>
  <div class="c s" style="grid-column:span 4;min-height:560px"><div class="app">${sym.replace("<svg ", '<svg style="width:220px;filter:drop-shadow(0 30px 40px #1C6EA466)" ')}${sym.replace("<svg ", '<svg style="width:120px" ')}${sym.replace("<svg ", '<svg style="width:64px" ')}${sym.replace("<svg ", '<svg style="width:32px" ')}</div><small>Ícone de app e favicon</small></div>
  <div class="c p" style="grid-column:span 4;min-height:560px"><div style="width:300px;height:300px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 10px #ffffff55">${symFlat.replace("<svg ", '<svg style="width:300px;height:300px;display:block" ')}</div><small>Foto de perfil</small></div>
</div>
<div class="sw">
  <div style="background:#0F2942;color:#fff"><b>Azul-marinho</b>#0F2942 · textos e símbolo</div>
  <div style="background:#7CC4F2;color:#0F2942"><b>Azul bebê</b>#7CC4F2 · superfícies</div>
  <div style="background:#FF168D;color:#fff"><b>Rosa-choque</b>#FF168D · destaques e ações</div>
  <div style="background:#fff;color:#0F2942;box-shadow:0 30px 80px -50px #1C6EA4"><b>Branco</b>#FFFFFF · fundo</div>
</div>
<div class="type">
  <div><span>Títulos · Sora</span><p style="font-family:Sora;font-weight:800;letter-spacing:-.04em">Aa Gestão</p></div>
  <div><span>Destaque · Fraunces itálico</span><p style="font-family:Fraunces;font-style:italic;font-weight:600;color:#FF168D">conectado</p></div>
  <div><span>Texto · Plus Jakarta Sans</span><p style="font-family:Jakarta;font-weight:500">Aa Empresa</p></div>
</div>
</body></html>`;

const b = await chromium.launch();
for (const [f, w, h, html, transparent] of shots) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(html);
  await p.screenshot({ path: `${B}/${f}`, omitBackground: transparent });
  await p.close();
}
const p = await b.newPage({ viewport: { width: 2400, height: 1000 } });
await p.setContent(sheet, { waitUntil: "load" });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: `${B}/nexora-identidade.png`, fullPage: true });
await b.close();
console.log("ok");
