/** Stories dos destaques do Instagram (1080×1920). Uso: node scripts/brand/stories.mjs */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const f = (p) => `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${p}`).toString("base64")}`;
const logo = readFileSync("public/brand/nexora-logo.svg", "utf8").replace("<svg ", '<svg style="height:92px;width:auto" ');
const stories = [
  ["teste", "Teste grátis", `Teste o <em>NEXORA</em> grátis.`, "Sem cartão de crédito. Escolha o plano e comece agora.",
    `<div class="g3">${[["7", "dias", "Start"], ["3", "dias", "Pro"], ["1", "dia", "Business"]].map(([n, d, p]) => `<div class="k"><b>${n}</b><span>${d}</span><small>${p}</small></div>`).join("")}</div>`],
  ["planos", "Planos", `Planos a partir de <em>R$ 129</em>.`, "Mensal ou anual (−17%). PIX, boleto ou cartão.",
    `<div class="list">${[["Start", "R$ 129/mês"], ["Pro", "R$ 289/mês"], ["Business", "R$ 649/mês"]].map(([a, b]) => `<div class="r"><b>${a}</b><span>${b}</span></div>`).join("")}</div>`],
  ["funcoes", "Funções", `Tudo da sua empresa <em>conectado.</em>`, "Um sistema só para o dia a dia inteiro.",
    `<div class="chips">${["Vendas", "Estoque", "Financeiro e DRE", "CRM e funil", "Compras", "Produção", "Serviços", "Equipe", "Tarefas", "Marketing", "Relatórios"].map((c, i) => `<span class="${i % 3 === 0 ? "pk" : ""}">${c}</span>`).join("")}</div>`],
  ["parceiros", "Parceiros", `Contador? Ganhe <em>20% todo mês.</em>`, "Indique o NEXORA aos seus clientes e receba comissão recorrente por PIX.",
    `<div class="steps">${["Cadastre-se: aprovação na hora", "Envie seu link aos clientes", "Receba 20% de cada pagamento"].map((s, i) => `<div><i>${i + 1}</i>${s}</div>`).join("")}</div>`],
  ["duvidas", "Dúvidas", `Ficou com <em>dúvida?</em>`, "Manda no direct que a gente responde 💬",
    `<div class="faq">${[["Precisa de cartão para testar?", "Não."], ["Precisa instalar algo?", "Não, funciona no navegador."], ["Posso cancelar quando quiser?", "Sim, direto no painel."], ["E se eu me arrepender?", "Reembolso em até 7 dias."]].map(([q, a]) => `<div><b>${q}</b><span>${a}</span></div>`).join("")}</div>`],
];
const css = `@font-face{font-family:Sora;src:url(${f("sora/files/sora-latin-wght-normal.woff2")});font-weight:100 900}
@font-face{font-family:Jakarta;src:url(${f("plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2")});font-weight:200 800}
@font-face{font-family:Fraunces;src:url(${f("fraunces/files/fraunces-latin-wght-italic.woff2")});font-style:italic;font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;font-family:Jakarta;color:#0F2942;padding:150px 90px;position:relative;overflow:hidden;
background:radial-gradient(900px 800px at 90% 5%,#bfe3fb,transparent 60%),radial-gradient(800px 700px at 0% 100%,#ffd6ea,transparent 60%),linear-gradient(180deg,#e6f4fe,#f7fbff)}
.tag{display:inline-block;margin-top:110px;font-family:Sora;font-weight:600;font-size:30px;letter-spacing:.16em;text-transform:uppercase;color:#FF168D;background:#fff;padding:16px 30px;border-radius:99px}
h1{margin-top:44px;font-family:Sora;font-weight:800;font-size:118px;line-height:1;letter-spacing:-.045em}h1 em{font-family:Fraunces;font-weight:600;color:#FF168D}
p{margin-top:40px;font-size:42px;line-height:1.35;color:#0F2942b0;font-weight:500}.box{margin-top:70px}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.k{background:#fff;border-radius:36px;padding:40px 30px;text-align:center;box-shadow:0 30px 60px -30px #1C6EA4}.k b{font-family:Sora;font-size:130px;display:block;line-height:1}.k span{font-size:36px;font-weight:600;color:#FF168D}.k small{display:block;margin-top:16px;font-size:32px;color:#0F294299}
.list .r,.faq div{background:#fff;border-radius:32px;padding:40px 44px;margin-bottom:22px;box-shadow:0 26px 50px -30px #1C6EA4;display:flex;justify-content:space-between;align-items:center;font-size:44px}.list b{font-family:Sora}.list span{color:#FF168D;font-weight:700}
.chips{display:flex;flex-wrap:wrap;gap:20px}.chips span{background:#fff;border-radius:99px;padding:24px 38px;font-size:40px;font-weight:600;box-shadow:0 18px 40px -22px #1C6EA4}.chips .pk{background:#FF168D;color:#fff}
.steps div{display:flex;align-items:center;gap:30px;background:#fff;border-radius:32px;padding:34px 40px;margin-bottom:22px;font-size:42px;font-weight:600;box-shadow:0 26px 50px -30px #1C6EA4}.steps i{font-style:normal;flex:none;width:76px;height:76px;border-radius:50%;background:#FF168D;color:#fff;display:grid;place-items:center;font-family:Sora}
.faq div{flex-direction:column;align-items:flex-start;gap:10px;padding:32px 40px}.faq b{font-size:38px}.faq span{font-size:36px;color:#FF168D;font-weight:700}
.cta{position:absolute;left:90px;right:90px;bottom:130px;background:#0F2942;color:#fff;border-radius:99px;padding:38px;text-align:center;font-family:Sora;font-weight:700;font-size:42px}.cta span{color:#FF168D}`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
for (const [id, tag, h, sub, box] of stories) {
  await p.setContent(`<style>${css}</style>${logo}<div><span class="tag">${tag}</span></div><h1>${h}</h1><p>${sub}</p><div class="box">${box}</div><div class="cta">Teste grátis · <span>link no perfil</span></div>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `public/brand/instagram/story-${id}.png` });
}
await b.close(); console.log("ok");
