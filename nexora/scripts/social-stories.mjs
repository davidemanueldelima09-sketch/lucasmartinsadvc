/**
 * Stories (1080×1920) a partir das artes do feed e molduras dos Reels.
 * Uso: node scripts/social-stories.mjs   (rode depois de scripts/social-posts.mjs)
 */
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const font = (p) => `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${p}`).toString("base64")}`;
const LOGO = readFileSync("public/brand/nexora-logo.svg", "utf8").replace("<svg ", '<svg style="height:84px;width:auto" ');
const CSS = `@font-face{font-family:Sora;src:url(${font("sora/files/sora-latin-wght-normal.woff2")});font-weight:100 900}
@font-face{font-family:Fraunces;src:url(${font("fraunces/files/fraunces-latin-wght-italic.woff2")});font-style:italic;font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;font-family:Sora;color:#0F2942;position:relative;overflow:hidden;
background:radial-gradient(900px 800px at 90% 0%,#bfe3fb,transparent 60%),radial-gradient(800px 700px at 0% 100%,#ffd6ea,transparent 60%),linear-gradient(180deg,#e6f4fe,#f7fbff)}
.logo{position:absolute;top:120px;left:0;right:0;display:flex;justify-content:center}
.cta{position:absolute;left:90px;right:90px;bottom:150px;background:#0F2942;color:#fff;border-radius:99px;padding:36px;text-align:center;font-weight:700;font-size:42px}.cta span{color:#FF168D}
h2{position:absolute;left:70px;right:70px;top:270px;text-align:center;font-weight:800;font-size:84px;line-height:1.02;letter-spacing:-.04em}h2 em{font-family:Fraunces;font-weight:600;color:#FF168D}`;

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
// 1) Story de cada arte do feed
for (const f of readdirSync("public/social").filter((x) => /^nexora-\d+\.png$/.test(x)).sort()) {
  const img = `data:image/png;base64,${readFileSync(`public/social/${f}`).toString("base64")}`;
  await p.setContent(`<style>${CSS}.art{position:absolute;left:60px;top:300px;width:960px;border-radius:44px;box-shadow:0 50px 100px -40px #1C6EA4}</style>
<div class="logo">${LOGO}</div><img class="art" src="${img}"><div class="cta">Teste grátis · <span>link no perfil</span></div>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `public/social/stories/story-${f.match(/\d+/)[0]}.png` });
}
// 2) Molduras dos Reels (o vídeo entra no meio, área 1080×608 a partir de y=656)
const reels = [
  ["01", "Sua empresa ainda vive <em>em planilhas?</em>"],
  ["02", "Painel, CRM e pedido <em>em 1 clique.</em>"],
  ["03", "Financeiro, estoque e produção <em>conectados.</em>"],
  ["04", "Serviços, equipe e relatórios <em>num só lugar.</em>"],
];
for (const [id, title] of reels) {
  await p.setContent(`<style>${CSS}.hole{position:absolute;left:0;top:656px;width:1080px;height:608px;background:#0F2942}</style>
<div class="logo">${LOGO}</div><h2>${title}</h2><div class="hole"></div><div class="cta">Teste grátis · <span>link no perfil</span></div>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `public/social/reels/frame-${id}.png` });
}
await b.close();
console.log("ok");
