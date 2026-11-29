/**
 * Reel vertical em motion graphics (1080×1920, 30 fps) renderizado quadro a quadro.
 * Uso: node scripts/brand/reel-motion.mjs saida-sem-audio.mp4
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
const { chromium } = createRequire(import.meta.url)("playwright");
const font = (p) => `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${p}`).toString("base64")}`;
const WORD = readFileSync("public/brand/nexora-logotipo.svg", "utf8").replace("<svg ", '<svg id="word" ');
const FPS = 30, DUR = 19, OUT = process.argv[2] ?? "reel-motion.mp4";

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Sora;src:url(${font("sora/files/sora-latin-wght-normal.woff2")});font-weight:100 900}
@font-face{font-family:Jakarta;src:url(${font("plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2")});font-weight:200 800}
@font-face{font-family:Fraunces;src:url(${font("fraunces/files/fraunces-latin-wght-italic.woff2")});font-style:italic;font-weight:100 900}
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;font-family:Sora;color:#0F2942;position:relative;background:#eaf6fe}
#bg{position:absolute;inset:-200px;background:radial-gradient(900px 900px at 80% 10%,#bfe3fb,transparent 60%),radial-gradient(800px 800px at 10% 95%,#ffd6ea,transparent 60%),linear-gradient(180deg,#e6f4fe,#f7fbff)}
.dot{position:absolute;border-radius:50%}
.abs{position:absolute;left:0;right:0;text-align:center;will-change:transform,opacity}
.h{font-weight:800;font-size:128px;letter-spacing:-.05em;line-height:1}
.acc{font-family:Fraunces;font-style:italic;font-weight:600;color:#FF168D;letter-spacing:-.02em}
.card{position:absolute;left:50%;top:50%;background:#fff;border-radius:34px;padding:30px 38px;box-shadow:0 30px 70px -30px #1C6EA4;font-family:Jakarta;font-weight:700;font-size:40px;white-space:nowrap;display:flex;gap:20px;align-items:center}
.card i{font-style:normal;width:62px;height:62px;border-radius:18px;display:grid;place-items:center;font-size:34px}
.card small{display:block;font-weight:500;font-size:28px;color:#0F294288}
.feat{position:absolute;left:90px;right:90px;top:560px}
.feat .tag{display:inline-block;font-size:30px;font-weight:700;letter-spacing:.14em;color:#FF168D;background:#fff;padding:14px 28px;border-radius:99px;text-transform:uppercase}
.feat h3{margin-top:36px;font-size:104px;font-weight:800;letter-spacing:-.045em;line-height:1}
.ui{margin-top:60px;background:#fff;border-radius:40px;padding:44px;box-shadow:0 40px 80px -36px #1C6EA4}
.row{display:flex;justify-content:space-between;align-items:center;font-family:Jakarta;font-size:42px;font-weight:700;padding:22px 0}.row+.row{border-top:3px solid #e3eef7}
.row span{color:#FF168D}
.bars{display:flex;align-items:flex-end;gap:24px;height:300px}.bars div{flex:1;border-radius:14px 14px 6px 6px;background:#7CC4F2}.bars div:nth-child(2n){background:#FF168D}
.opt{position:absolute;left:110px;right:110px;height:170px;border-radius:44px;background:#fff;box-shadow:0 30px 60px -30px #1C6EA4;display:flex;align-items:center;gap:36px;padding:0 44px;font-size:52px;font-weight:700}
.opt b{width:100px;height:100px;border-radius:50%;background:#0F2942;color:#fff;display:grid;place-items:center;font-size:56px;flex:none}
.cta{position:absolute;left:50%;top:1100px;transform:translateX(-50%);background:#FF168D;color:#fff;font-weight:800;font-size:72px;padding:46px 90px;border-radius:99px;white-space:nowrap;box-shadow:0 30px 70px -20px #FF168D}
#flash{position:absolute;inset:0;background:#fff;opacity:0}
</style></head><body>
<div id="bg"></div><div id="dots"></div>
<div id="hook" class="abs h" style="top:700px"><div id="w1">Sua empresa</div><div id="w2" style="margin-top:20px">tá uma <span class="acc">bagunça?</span></div></div>
<div id="chaos">
  <div class="card" data-x="-250" data-y="-430" data-r="-9"><i style="background:#e6f4fe">📊</i><div>vendas_FINAL_v3.xlsx<small>planilha desatualizada</small></div></div>
  <div class="card" data-x="210" data-y="-170" data-r="7"><i style="background:#ffe5f2">📒</i><div>Caderno do estoque<small>contagem à mão</small></div></div>
  <div class="card" data-x="-200" data-y="110" data-r="-5"><i style="background:#e6f4fe">💬</i><div>238 mensagens<small>pedidos no WhatsApp</small></div></div>
  <div class="card" data-x="190" data-y="380" data-r="8"><i style="background:#ffe5f2">🧾</i><div>Boletos no e-mail<small>quem já pagou?</small></div></div>
</div>
<svg id="sym" viewBox="0 0 512 512" style="position:absolute;left:290px;top:560px;width:500px;height:500px">
  <rect id="symbg" width="512" height="512" rx="118" fill="#0F2942"/>
  <path id="npath" d="M150 362 V150 L362 362 V150" fill="none" stroke="#fff" stroke-width="56" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="724" stroke-dashoffset="724"/>
  <circle id="n1" cx="150" cy="362" r="44" fill="#7CC4F2"/><circle id="n2" cx="362" cy="150" r="44" fill="#FF168D"/>
</svg>
<div id="wordwrap" style="position:absolute;left:160px;width:760px;top:1150px">${WORD}</div>
<div id="tagline" class="abs" style="top:1330px;font-family:Jakarta;font-size:46px;font-weight:600;color:#0F2942aa">Tudo da sua empresa <span class="acc" style="font-size:52px">conectado.</span></div>
<div id="f0" class="feat"><span class="tag">Vendas</span><h3>Vendeu?<br>O estoque <span class="acc">já baixou.</span></h3><div class="ui"><div class="row">Pedido #518<span>confirmado</span></div><div class="row">Estoque<span id="stk">48 un.</span></div></div></div>
<div id="f1" class="feat"><span class="tag">Orçamentos</span><h3>Orçamento vira <span class="acc">pedido</span> em 1 clique.</h3><div class="ui"><div class="row">Orçamento #1042<span>R$ 2.480</span></div><div class="row">→ Pedido #519<span>pronto</span></div></div></div>
<div id="f2" class="feat"><span class="tag">Financeiro</span><h3>Veja o <span class="acc">lucro</span> do mês.</h3><div class="ui"><div class="bars">${[30, 45, 38, 58, 50, 72, 64, 90].map(() => "<div></div>").join("")}</div><div class="row" style="margin-top:20px">Resultado<span id="lucro">R$ 0</span></div></div></div>
<div id="f3" class="feat"><span class="tag">Tudo conectado</span><h3>Vendas, estoque e financeiro <span class="acc">num lugar só.</span></h3></div>
<div id="ask" class="abs h" style="top:330px;font-size:104px">Qual é a sua<br><span class="acc">maior dor?</span></div>
<div id="o1" class="opt" style="top:760px"><b>1</b>Planilhas</div>
<div id="o2" class="opt" style="top:970px"><b>2</b>Controle de estoque</div>
<div id="o3" class="opt" style="top:1180px"><b>3</b>Saber o lucro</div>
<div id="comment" class="abs" style="top:1450px;font-size:62px;font-weight:800">Comente <span class="acc">1, 2 ou 3</span> 👇</div>
<div id="endsym"></div>
<div id="end1" class="abs h" style="top:600px;font-size:110px">Teste o NEXORA<br><span class="acc">grátis.</span></div>
<div id="cta" class="cta">Teste grátis</div>
<div id="end2" class="abs" style="top:1330px;font-family:Jakarta;font-size:48px;font-weight:700">Sem cartão · <span style="color:#FF168D">link no perfil</span></div>
<div id="flash"></div>
<script>
const $ = (id) => document.getElementById(id);
const cl = (x) => Math.max(0, Math.min(1, x));
const p = (t, a, b) => cl((t - a) / (b - a));
const eo = (x) => 1 - Math.pow(1 - x, 3);
const eb = (x) => { const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const ei = (x) => x * x * x;
function show(el, o, tr = "") { el.style.opacity = o; el.style.transform = tr; }
// pontos flutuantes
const dots = []; for (let i = 0; i < 26; i++) { const d = document.createElement("div"); d.className = "dot"; const s = 8 + (i * 37) % 22;
  d.style.width = d.style.height = s + "px"; d.style.background = i % 3 ? "#7CC4F2" : "#FF168D"; d.style.opacity = .35; $("dots").appendChild(d);
  dots.push({ d, x: (i * 263) % 1080, y: (i * 491) % 1920, sp: 20 + (i * 13) % 40 }); }
const cards = [...document.querySelectorAll(".card")];
window.render = (t) => {
  dots.forEach(({ d, x, y, sp }, i) => { d.style.transform = "translate(" + (x + Math.sin(t * .8 + i) * 30) + "px," + ((y - t * sp) % 1920 + 1920) % 1920 + "px)"; });
  $("bg").style.transform = "scale(" + (1.05 + .03 * Math.sin(t * .6)) + ")";
  // 1. gancho
  const h1 = eb(p(t, .1, .6)), h2 = eb(p(t, .5, 1.0)), hOut = p(t, 1.8, 2.2);
  show($("w1"), h1 * (1 - hOut), "translateY(" + (60 * (1 - h1)) + "px) scale(" + (.8 + .2 * h1) + ")");
  show($("w2"), h2 * (1 - hOut), "translateY(" + (60 * (1 - h2)) + "px) scale(" + (.8 + .2 * h2) + ")");
  $("hook").style.transform = "scale(" + (1 + hOut * .4) + ")"; $("hook").style.filter = "blur(" + hOut * 12 + "px)";
  // 2. caos
  cards.forEach((c, i) => {
    const inP = eb(p(t, 2.1 + i * .25, 2.6 + i * .25)); const suck = ei(p(t, 5.2, 6.0));
    const x = +c.dataset.x, y = +c.dataset.y, r = +c.dataset.r;
    const shake = t > 3 && t < 5.2 ? Math.sin(t * 40 + i) * 6 : 0;
    const k = 1 - suck;
    c.style.opacity = inP * (1 - p(t, 5.7, 6.0));
    c.style.transform = "translate(-50%,-50%) translate(" + (x * k + shake + (1 - inP) * (i % 2 ? 600 : -600)) + "px," + (y * k) + "px) rotate(" + (r * k + shake) + "deg) scale(" + (.6 + .4 * inP) * (1 - .8 * suck) + ")";
  });
  // 3. símbolo se desenha + logotipo
  const sIn = eb(p(t, 5.8, 6.4)), sOut = p(t, 8.3, 8.7);
  $("sym").style.opacity = sIn * (1 - sOut);
  $("sym").style.transform = "scale(" + (.3 + .7 * sIn) * (1 - .3 * sOut) + ") rotate(" + (-12 * (1 - sIn)) + "deg)";
  $("npath").style.strokeDashoffset = 724 * (1 - eo(p(t, 6.1, 7.0)));
  [["n1", 6.05], ["n2", 6.95]].forEach(([id, at]) => { const k = eb(p(t, at, at + .35)); $(id).style.transform = "scale(" + k + ")"; $(id).style.transformOrigin = id === "n1" ? "150px 362px" : "362px 150px"; });
  const wIn = eo(p(t, 7.0, 7.6));
  $("wordwrap").style.opacity = wIn * (1 - sOut); $("wordwrap").style.transform = "translateY(" + 40 * (1 - wIn) + "px)";
  $("wordwrap").style.clipPath = "inset(0 " + (100 - 100 * wIn) + "% 0 0)";
  const tg = eo(p(t, 7.5, 8.0)); show($("tagline"), tg * (1 - sOut), "translateY(" + 30 * (1 - tg) + "px)");
  $("flash").style.opacity = Math.max(0, 1 - Math.abs(t - 6.0) * 6) * .7;
  // 4. funções (1,25 s cada)
  ["f0", "f1", "f2", "f3"].forEach((id, i) => {
    const a = 8.6 + i * 1.25, inP = eo(p(t, a, a + .35)), out = p(t, a + 1.05, a + 1.25);
    show($(id), inP * (1 - out), "translateX(" + (140 * (1 - inP) - 140 * out) + "px)");
  });
  $("stk").textContent = Math.round(50 - 2 * p(t, 9.0, 9.4)) + " un.";
  document.querySelectorAll(".bars div").forEach((b, i) => { b.style.height = [30, 45, 38, 58, 50, 72, 64, 90][i] * eo(p(t, 11.2 + i * .05, 11.6 + i * .05)) + "%"; });
  $("lucro").textContent = "R$ " + Math.round(18450 * eo(p(t, 11.2, 11.9))).toLocaleString("pt-BR");
  // 5. interativo
  const aIn = eb(p(t, 13.6, 14.0)), aOut = p(t, 16.3, 16.6);
  show($("ask"), aIn * (1 - aOut), "scale(" + (.85 + .15 * aIn) + ")");
  ["o1", "o2", "o3"].forEach((id, i) => { const k = eb(p(t, 14.0 + i * .2, 14.4 + i * .2)); show($(id), k * (1 - aOut), "translateX(" + 200 * (1 - k) + "px)"); });
  const cIn = eb(p(t, 14.8, 15.2)); show($("comment"), cIn * (1 - aOut), "scale(" + (1 + .06 * Math.sin(t * 8) * cIn) + ")");
  // 6. fechamento
  const e1 = eb(p(t, 16.6, 17.0)); show($("end1"), e1, "translateY(" + 50 * (1 - e1) + "px)");
  const e2 = eb(p(t, 17.0, 17.4)); $("cta").style.opacity = e2; $("cta").style.transform = "translateX(-50%) scale(" + (.6 + .4 * e2) * (1 + .04 * Math.sin(t * 7) * e2) + ")";
  const e3 = eo(p(t, 17.3, 17.7)); show($("end2"), e3, "translateY(" + 30 * (1 - e3) + "px)");
  document.body.style.opacity = 1 - p(t, 18.6, 19);
};
render(0);
</script></body></html>`;

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT]);
const total = FPS * DUR;
for (let i = 0; i < total; i++) {
  await page.evaluate((t) => window.render(t), i / FPS);
  const buf = await page.screenshot({ type: "jpeg", quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  if (i % 90 === 0) console.log(`quadro ${i}/${total}`);
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
await b.close();
console.log("pronto", OUT);
