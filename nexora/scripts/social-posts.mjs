/**
 * Gera as artes de divulgação do NEXORA (1080×1350, Instagram/Facebook/LinkedIn) em public/social/.
 * Uso: node scripts/social-posts.mjs   (só afirmações que o sistema cumpre — ver DECISIONS.md)
 */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

// Fontes embutidas (data URL): página gerada em about:blank não carrega file://
const F = (p) => `data:font/woff2;base64,${readFileSync(path.resolve("node_modules/@fontsource-variable", p)).toString("base64")}`;
const SITE = "nexora-app-black.vercel.app";
const LOGO = readFileSync("public/brand/nexora-logo.svg", "utf8").replace("<svg ", '<svg style="height:64px;width:auto" ');

export const POSTS = [
  { id: "01", tag: "Gestão", h: ["Sua empresa em", "5 planilhas?", "Coloque tudo", "num lugar só."], acc: 3, sub: "Vendas, estoque, financeiro, clientes e equipe conectados no NEXORA.", ui: { t: "chips", items: ["Vendas", "Estoque", "Financeiro", "CRM", "Compras", "Equipe", "Relatórios"] } },
  { id: "02", tag: "Teste grátis", h: ["Teste o", "NEXORA", "grátis."], acc: 2, sub: "Sem cartão de crédito. Até 7 dias para conhecer tudo.", ui: { t: "kpis", items: [["7 dias", "plano Start"], ["3 dias", "plano Pro"], ["0", "cartão"]] } },
  { id: "03", tag: "Estoque", h: ["Vendeu?", "O estoque", "já baixou."], acc: 2, sub: "Ao confirmar o pedido, o estoque e o financeiro se atualizam sozinhos.", ui: { t: "flow", items: ["Pedido confirmado", "Estoque atualizado", "Conta a receber criada"] } },
  { id: "04", tag: "Vendas", h: ["Orçamento", "vira pedido", "em 1 clique."], acc: 1, sub: "Itens, cliente e valores copiados. Sem digitar de novo.", ui: { t: "list", items: [["Orçamento #1042", "R$ 2.480,00"], ["→ Pedido #518", "pronto para confirmar"]] } },
  { id: "05", tag: "Financeiro", h: ["Sabe quanto", "sua empresa", "lucrou", "este mês?"], acc: 2, sub: "Contas a pagar e receber, fluxo de caixa e DRE no mesmo painel.", ui: { t: "bars" } },
  { id: "06", tag: "CRM", h: ["Nenhum cliente", "esquecido no", "funil."], acc: 2, sub: "Acompanhe cada negociação da prospecção ao fechamento.", ui: { t: "chips", items: ["Prospecção", "Qualificação", "Proposta", "Negociação", "Ganho"] } },
  { id: "07", tag: "Segmentos", h: ["Feito para", "o seu tipo", "de negócio."], acc: 2, sub: "Comércio, serviços, indústria e mais: o NEXORA recomenda os módulos certos.", ui: { t: "chips", items: ["Comércio", "Serviços", "Indústria", "Alimentação", "Saúde", "Beleza"] } },
  { id: "08", tag: "Segurança", h: ["Seus dados", "protegidos", "e só seus."], acc: 1, sub: "Isolamento por empresa, permissões por usuário, verificação em duas etapas e LGPD.", ui: { t: "flow", items: ["Dados isolados por empresa", "Permissões por papel", "Auditoria de cada ação"] } },
  { id: "09", tag: "Contadores", h: ["Contador?", "Ganhe 20%", "todo mês."], acc: 1, sub: "Indique o NEXORA aos seus clientes e receba comissão recorrente por PIX.", ui: { t: "kpis", items: [["20%", "de cada pagamento"], ["PIX", "automático"], ["Todo mês", "recorrente"]] }, url: `${SITE}/parceiros` },
  { id: "10", tag: "Compras", h: ["Mercadoria", "chegou? Entrou", "no estoque."], acc: 1, sub: "Do pedido de compra ao recebimento, com entrada automática no estoque.", ui: { t: "list", items: [["Pedido de compra #77", "recebido"], ["+190 unidades", "entrada registrada"]] } },
  { id: "11", tag: "Indique e ganhe", h: ["Indicou,", "a empresa", "assinou?", "1 mês grátis."], acc: 3, sub: "Clientes que indicam o NEXORA ganham um mês sem pagar.", ui: { t: "flow", items: ["Envie seu link", "A empresa indicada assina", "Você ganha 1 mês grátis"] } },
  { id: "12", tag: "Planos", h: ["Gestão", "completa a", "partir de", "R$ 129/mês."], acc: 3, sub: "Planos Start, Pro e Business. Mensal ou anual. PIX, boleto ou cartão.", ui: { t: "kpis", items: [["Start", "R$ 129"], ["Pro", "R$ 289"], ["Business", "R$ 649"]] }, url: `${SITE}/planos` },
];

function uiHtml(ui) {
  if (ui.t === "chips") return `<div class="chips">${ui.items.map((c, i) => `<span class="chip ${i % 3 === 0 ? "pk" : ""}">${c}</span>`).join("")}</div>`;
  if (ui.t === "kpis") return `<div class="kpis">${ui.items.map(([a, b]) => `<div class="kpi"><b>${a}</b><span>${b}</span></div>`).join("")}</div>`;
  if (ui.t === "flow") return `<div class="flow">${ui.items.map((x, i) => `<div class="step"><i>${i + 1}</i>${x}</div>`).join("")}</div>`;
  if (ui.t === "list") return `<div class="card">${ui.items.map(([a, b]) => `<div class="row"><b>${a}</b><span>${b}</span></div>`).join("")}</div>`;
  if (ui.t === "bars") return `<div class="card bars">${[38, 52, 44, 66, 58, 80, 72, 92].map((v, i) => `<div style="height:${v}%" class="${i % 2 ? "pk" : ""}"></div>`).join("")}</div>`;
  return "";
}

function html(p) {
  const lines = p.h.map((l, i) => (i === p.acc ? `<span class="acc">${l}</span>` : l)).join("<br>");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Sora;src:url(${F("sora/files/sora-latin-wght-normal.woff2")});font-weight:100 900}
@font-face{font-family:Jakarta;src:url(${F("plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2")});font-weight:200 800}
@font-face{font-family:Fraunces;src:url(${F("fraunces/files/fraunces-latin-wght-italic.woff2")});font-style:italic;font-weight:100 900}
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1350px;font-family:Jakarta;color:#0f2942;background:radial-gradient(900px 700px at 85% 0%,#bfe3fb,transparent 60%),radial-gradient(700px 600px at 0% 100%,#ffd6ea,transparent 60%),linear-gradient(180deg,#e6f4fe,#f7fbff);position:relative;overflow:hidden;padding:84px 84px 0}
.dots{position:absolute;inset:0;background-image:radial-gradient(#0f294218 1.6px,transparent 1.6px);background-size:28px 28px;mask-image:radial-gradient(ellipse at 80% 10%,#000,transparent 70%)}
.top{display:flex;align-items:center;justify-content:space-between;position:relative}
.logo{display:flex;align-items:center;gap:16px;font-family:Sora;font-weight:700;font-size:34px;letter-spacing:.22em}
.logo i{width:60px;height:60px;border-radius:16px;background:#0f2942;color:#fff;display:grid;place-items:center;font-style:normal;letter-spacing:0;font-size:36px;position:relative}
.logo i:after{content:"";position:absolute;top:11px;right:12px;width:11px;height:11px;border-radius:50%;background:#ff168d}
.tag{font-family:Sora;font-weight:600;font-size:24px;letter-spacing:.14em;text-transform:uppercase;color:#ff168d;background:#fff;padding:14px 24px;border-radius:99px;box-shadow:0 10px 30px -12px #1c6ea480}
h1{position:relative;margin-top:96px;font-family:Sora;font-weight:800;font-size:112px;line-height:.98;letter-spacing:-.045em}
.acc{font-family:Fraunces;font-style:italic;font-weight:600;color:#ff168d;letter-spacing:-.02em}
p.sub{position:relative;margin-top:40px;font-size:38px;line-height:1.35;color:#0f2942b3;max-width:880px;font-weight:500}
.ui{position:relative;margin-top:52px}
.chips{display:flex;flex-wrap:wrap;gap:16px}.chip{background:#fff;border-radius:99px;padding:18px 30px;font-size:30px;font-weight:600;box-shadow:0 12px 30px -14px #1c6ea499}.chip.pk{background:#ff168d;color:#fff}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.kpi{background:#fff;border-radius:28px;padding:30px;box-shadow:0 20px 50px -24px #1c6ea4aa}.kpi b{display:block;font-family:Sora;font-size:52px;letter-spacing:-.03em}.kpi span{font-size:26px;color:#0f294299}
.flow{display:grid;gap:16px}.step{display:flex;align-items:center;gap:22px;background:#fff;border-radius:24px;padding:24px 28px;font-size:32px;font-weight:600;box-shadow:0 16px 40px -22px #1c6ea4aa}.step i{font-style:normal;width:52px;height:52px;border-radius:50%;background:#ff168d;color:#fff;display:grid;place-items:center;font-family:Sora;font-size:26px}
.card{background:#fff;border-radius:32px;padding:16px 32px;box-shadow:0 24px 60px -26px #1c6ea4bb}.row{display:flex;justify-content:space-between;align-items:center;padding:24px 0;font-size:32px}.row+.row{border-top:2px solid #e3eef7}.row span{color:#ff168d;font-weight:700}
.bars{display:flex;align-items:flex-end;gap:22px;height:230px;padding:28px 32px}.bars div{flex:1;background:#7cc4f2;border-radius:12px 12px 4px 4px}.bars .pk{background:#ff168d}
.foot{position:absolute;left:0;right:0;bottom:0;height:130px;background:#0f2942;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 84px}
.foot b{font-family:Sora;font-size:34px}.foot span{background:#ff168d;padding:18px 30px;border-radius:99px;font-weight:700;font-size:28px}
</style></head><body><div class="dots"></div>
<div class="top"><div class="logo">${LOGO}</div><div class="tag">${p.tag}</div></div>
<h1>${lines}</h1><p class="sub">${p.sub}</p><div class="ui">${uiHtml(p.ui)}</div>
<div class="foot"><b>${p.url ?? SITE}</b><span>Teste grátis</span></div></body></html>`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const p of POSTS) {
    await page.setContent(html(p), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `public/social/nexora-${p.id}.png` });
  }
  await b.close();
  console.log(`${POSTS.length} artes em public/social/`);
}
