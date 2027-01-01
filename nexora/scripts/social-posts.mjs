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
  { id: "13", tag: "Equipe", h: ["Cada tarefa", "com dono", "e prazo."], acc: 1, sub: "Distribua tarefas, acompanhe metas e mantenha a equipe alinhada.", ui: { t: "list", items: [["Conferir estoque", "Ana · hoje"], ["Ligar para cliente", "Bruno · amanhã"]] } },
  { id: "14", tag: "Relatórios", h: ["Relatório", "pronto em", "1 clique."], acc: 2, sub: "Vendas, clientes e produtos em Excel ou PDF, sem montar planilha.", ui: { t: "chips", items: ["Excel", "PDF", "Vendas", "Clientes", "Produtos"] } },
  { id: "15", tag: "Produção", h: ["Produção", "organizada", "do início", "ao fim."], acc: 1, sub: "Ordens de produção no mesmo sistema das vendas e do estoque.", ui: { t: "flow", items: ["Ordem de produção criada", "Insumos controlados", "Produto pronto no estoque"] } },
  { id: "16", tag: "Serviços", h: ["Sua agenda", "de serviços", "em ordem."], acc: 1, sub: "Ordens de serviço organizadas por técnico e por dia.", ui: { t: "list", items: [["OS #231 · Instalação", "Seg 09:00"], ["OS #232 · Manutenção", "Ter 14:00"]] } },
  { id: "17", tag: "Permissões", h: ["Cada pessoa", "vê só o que", "precisa."], acc: 2, sub: "5 papéis de acesso: do proprietário a quem só consulta.", ui: { t: "chips", items: ["Proprietário", "Administrador", "Gestor", "Colaborador", "Leitura"] } },
  { id: "18", tag: "Várias empresas", h: ["Tem mais", "de uma", "empresa?"], acc: 2, sub: "Troque entre elas em 1 clique, com os dados sempre separados.", ui: { t: "list", items: [["Loja Centro", "ativa"], ["Loja Shopping", "1 clique"]] } },
  { id: "19", tag: "Dica de gestão", h: ["Separe o", "dinheiro", "da empresa", "do seu."], acc: 1, sub: "Conta da empresa só para a empresa. É o primeiro passo para saber o lucro real.", ui: { t: "none" } },
  { id: "20", tag: "Dica de gestão", h: ["3 números", "para olhar", "toda semana."], acc: 0, sub: "Vendas, caixa e estoque. No NEXORA, os três estão no painel.", ui: { t: "kpis", items: [["Vendas", "da semana"], ["Caixa", "disponível"], ["Estoque", "em alerta"]] } },
  { id: "21", tag: "Planilhas", h: ["A planilha", "quebrou", "de novo?"], acc: 1, sub: "Troque fórmulas e versões perdidas por um sistema que se atualiza sozinho.", ui: { t: "flow", items: ["Venda registrada", "Estoque e financeiro atualizados", "Relatório pronto"] } },
  { id: "22", tag: "Contadores", h: ["Clientes", "organizados,", "contador", "feliz."], acc: 1, sub: "Indique o NEXORA aos seus clientes e ganhe 20% todo mês por PIX.", ui: { t: "kpis", items: [["20%", "recorrente"], ["Na hora", "aprovação"], ["Dia 10", "PIX"]] }, url: `${SITE}/parceiros` },
  { id: "23", tag: "Comece hoje", h: ["Teste,", "aprove e", "só depois", "assine."], acc: 3, sub: "Teste grátis sem cartão. Gostou? Assine e continue de onde parou.", ui: { t: "flow", items: ["Crie sua conta", "Teste o plano grátis", "Assine quando quiser"] } },
  { id: "24", tag: "Boas festas", h: ["Boas festas", "da equipe", "NEXORA."], acc: 0, sub: "Obrigado por empreender com a gente. Que venha um ano de casa organizada.", ui: { t: "none" } },
  { id: "25", tag: "2027", h: ["2027 com a", "empresa", "organizada."], acc: 2, sub: "Comece o ano com vendas, estoque e financeiro no mesmo lugar.", ui: { t: "kpis", items: [["Vendas", "no controle"], ["Estoque", "em dia"], ["Lucro", "à vista"]] } },
  { id: "26", tag: "Pagamento", h: ["PIX, boleto", "ou cartão.", "Mensal sem", "fidelidade."], acc: 3, sub: "No plano mensal, cancele quando quiser. E se se arrepender, reembolso em até 7 dias.", ui: { t: "chips", items: ["PIX", "Boleto", "Cartão", "Mensal sem fidelidade"] } },
  { id: "27", tag: "Dica de gestão", h: ["3 metas", "simples para", "janeiro."], acc: 0, sub: "Vender mais que o mês passado, fechar o caixa toda semana e zerar o estoque parado.", ui: { t: "list", items: [["Vendas", "> dezembro"], ["Caixa", "toda sexta"], ["Estoque parado", "zerar"]] } },
  { id: "28", tag: "Orçamentos", h: ["Cliente", "pediu preço?", "Responda", "em minutos."], acc: 2, sub: "Monte o orçamento no sistema e, se aprovar, ele vira pedido em 1 clique.", ui: { t: "flow", items: ["Orçamento enviado", "Cliente aprovou", "Pedido criado"] } },
  { id: "29", tag: "Financeiro", h: ["Conta", "vencida é", "juro na", "certa."], acc: 0, sub: "O painel financeiro mostra o que venceu e o que vence nos próximos 30 dias.", ui: { t: "list", items: [["Aluguel", "vence dia 05"], ["Fornecedor", "venceu ontem"]] } },
  { id: "30", tag: "Estoque", h: ["Produto", "acabando?", "Saiba antes", "de faltar."], acc: 2, sub: "Defina o estoque mínimo e veja na hora os itens abaixo dele.", ui: { t: "kpis", items: [["Mínimo", "por produto"], ["Alerta", "no painel"], ["Filtro", "abaixo do mínimo"]] } },
  { id: "31", tag: "Teste grátis", h: ["Escolha", "o plano e", "teste grátis."], acc: 2, sub: "Start com 7 dias, Pro com 3 e Business com 1. Sem cartão.", ui: { t: "kpis", items: [["7 dias", "Start"], ["3 dias", "Pro"], ["1 dia", "Business"]] } },
  { id: "32", tag: "Dica de gestão", h: ["Anote", "toda saída,", "até o", "cafezinho."], acc: 1, sub: "Gasto pequeno que não entra na conta some com o lucro no fim do mês.", ui: { t: "none" } },
  { id: "33", tag: "Clientes", h: ["Conheça", "quem compra", "de você."], acc: 1, sub: "Ficha do cliente com contatos, compras e pagamentos no mesmo lugar.", ui: { t: "list", items: [["Maria Souza", "12 compras"], ["Padaria Sol", "em dia"]] } },
  { id: "34", tag: "Dica de gestão", h: ["Preço", "= custo +", "despesas +", "lucro."], acc: 3, sub: "Se o preço só cobre o custo do produto, quem paga o aluguel é você.", ui: { t: "flow", items: ["Custo do produto", "Parte das despesas fixas", "Margem de lucro"] } },
  { id: "35", tag: "Contas a receber", h: ["Quem está", "te devendo?"], acc: 1, sub: "Cada conta a receber com o nome do cliente e o vencimento. O que venceu aparece em destaque.", ui: { t: "kpis", items: [["Vencido", "em destaque"], ["A vencer", "30 dias"], ["Cliente", "em cada conta"]] } },
  { id: "36", tag: "Planos", h: ["Comece", "2027 com", "tudo no", "lugar."], acc: 3, sub: "Planos a partir de R$ 129/mês, mensal sem fidelidade. Teste grátis antes.", ui: { t: "chips", items: ["Start R$ 129", "Pro R$ 289", "Business R$ 649"] } },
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
