/** Carrosséis do Instagram (1080×1350). Uso: node scripts/social-carousel.mjs */
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const F = (p) => `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${p}`).toString("base64")}`;
const LOGO = readFileSync("public/brand/nexora-logo.svg", "utf8").replace("<svg ", '<svg style="height:60px;width:auto" ');

export const CARROSSEIS = {
  "erros": [
    { cover: true, h: "5 erros que <em>travam</em> a pequena empresa", sub: "Salve para revisar a sua." },
    { n: 1, h: "Misturar o dinheiro da empresa com o <em>seu</em>", sub: "Sem separar, você nunca sabe quanto a empresa realmente ganha. Conta da empresa é só da empresa." },
    { n: 2, h: "Controlar o estoque no <em>caderno</em>", sub: "Contagem à mão atrasa e erra. O estoque precisa baixar no momento da venda." },
    { n: 3, h: "Achar que vender muito é <em>lucrar</em>", sub: "Faturamento não é lucro. Sem acompanhar despesas e custos, a conta não fecha." },
    { n: 4, h: "Esquecer de <em>cobrar</em> e de acompanhar clientes", sub: "Conta a receber sem controle vira dinheiro perdido. Negociação sem acompanhamento esfria." },
    { n: 5, h: "Depender de planilhas que <em>ninguém atualiza</em>", sub: "Versões diferentes, fórmulas quebradas e decisões no escuro." },
    { cta: true, h: "O NEXORA ajuda a <em>evitar esses erros.</em>", sub: "Vendas, estoque, financeiro e clientes conectados. Teste grátis, sem cartão." },
  ],
};

const css = `@font-face{font-family:Sora;src:url(${F("sora/files/sora-latin-wght-normal.woff2")});font-weight:100 900}
@font-face{font-family:Jakarta;src:url(${F("plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2")});font-weight:200 800}
@font-face{font-family:Fraunces;src:url(${F("fraunces/files/fraunces-latin-wght-italic.woff2")});font-style:italic;font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;font-family:Jakarta;color:#0F2942;padding:90px;position:relative;overflow:hidden;
background:radial-gradient(900px 700px at 90% 0%,#bfe3fb,transparent 60%),radial-gradient(700px 600px at 0% 100%,#ffd6ea,transparent 60%),linear-gradient(180deg,#e6f4fe,#f7fbff)}
.top{display:flex;justify-content:space-between;align-items:center}.pg{font-family:Sora;font-weight:700;font-size:28px;color:#0F294266}
h1{font-family:Sora;font-weight:800;letter-spacing:-.045em;line-height:1.02}h1 em{font-family:Fraunces;font-weight:600;color:#FF168D;font-style:italic}
p{font-size:42px;line-height:1.4;color:#0F2942b3;font-weight:500;margin-top:44px}
.num{font-family:Sora;font-weight:800;font-size:260px;line-height:1;color:#FF168D;margin-top:70px;letter-spacing:-.05em}
.btn{position:absolute;left:90px;right:90px;bottom:110px;background:#0F2942;color:#fff;border-radius:99px;padding:36px;text-align:center;font-family:Sora;font-weight:700;font-size:40px}.btn span{color:#FF168D}
.swipe{position:absolute;right:90px;bottom:110px;font-family:Sora;font-weight:700;font-size:34px;color:#FF168D}`;

const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1080, height: 1350 } });
for (const [id, slides] of Object.entries(CARROSSEIS)) {
  mkdirSync(`public/social/carrossel/${id}`, { recursive: true });
  for (const [i, s] of slides.entries()) {
    const body = s.cover
      ? `<h1 style="font-size:132px;margin-top:190px">${s.h}</h1><p>${s.sub}</p><div class="swipe">Arraste →</div>`
      : s.cta
      ? `<h1 style="font-size:108px;margin-top:220px">${s.h}</h1><p>${s.sub}</p><div class="btn">Teste grátis · <span>link no perfil</span></div>`
      : `<div class="num">${s.n}</div><h1 style="font-size:92px;margin-top:20px">${s.h}</h1><p>${s.sub}</p><div class="swipe">→</div>`;
    await page.setContent(`<style>${css}</style><div class="top">${LOGO}<span class="pg">${i + 1}/${slides.length}</span></div>${body}`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `public/social/carrossel/${id}/${String(i + 1).padStart(2, "0")}.png` });
  }
}
await b.close(); console.log("ok");
