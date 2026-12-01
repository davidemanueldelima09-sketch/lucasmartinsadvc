import type { DB, Venda } from './types'
import { totaisVenda } from './calc'

const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const dataBR = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '')

/** número do contato no formato do wa.me (só dígitos, com 55), ou '' se o contato não é telefone */
export function numeroWhats(contato: string): string {
  const d = (contato || '').replace(/\D/g, '')
  if (d.length < 10 || d.length > 13) return ''
  return d.length <= 11 ? '55' + d : d
}

/** abre o WhatsApp (app ou web) com a mensagem pronta; sem número, o WhatsApp pede para escolher o contato */
export function abrirWhats(contato: string, texto: string) {
  const n = numeroWhats(contato)
  const url = `https://wa.me/${n}?text=${encodeURIComponent(texto)}`
  window.open(url, '_blank', 'noopener')
}

function linhasItens(v: Venda) {
  return v.itens.map((i) => `• ${i.qtd}× ${i.descricao} — ${brl(i.qtd * i.precoUnit)}`).join('\n')
}

const primeiroNome = (n: string) => (n || '').trim().split(/\s+/)[0] || ''

export function msgOrcamento(db: DB, v: Venda) {
  const t = totaisVenda(v)
  const partes = [
    `Olá${v.cliente ? ', ' + primeiroNome(v.cliente) : ''}! Segue o orçamento da ${db.config.nomeLoja}:`,
    '',
    linhasItens(v),
  ]
  if (v.freteCobrado) partes.push(`• Frete — ${brl(v.freteCobrado)}`)
  if (v.desconto) partes.push(`• Desconto — -${brl(v.desconto)}`)
  partes.push('', `*Total: ${brl(t.receita)}*`)
  if (v.prazo) partes.push(`Entrega prevista: ${dataBR(v.prazo)}`)
  if (v.obs) partes.push('', v.obs)
  partes.push('', 'Posso confirmar o pedido? 😊')
  return partes.join('\n')
}

export function msgPronto(db: DB, v: Venda) {
  const t = totaisVenda(v)
  return [
    `Olá${v.cliente ? ', ' + primeiroNome(v.cliente) : ''}! Seu pedido #${v.numero} da ${db.config.nomeLoja} está pronto! 🎉`,
    '',
    linhasItens(v),
    '',
    v.pago ? 'Pagamento já confirmado. Como prefere receber?' : `Total: ${brl(t.receita)}. Como prefere pagar e receber?`,
  ].join('\n')
}

export function msgCobranca(db: DB, v: Venda) {
  const t = totaisVenda(v)
  return [
    `Olá${v.cliente ? ', ' + primeiroNome(v.cliente) : ''}! Tudo bem?`,
    `Passando para lembrar do pagamento do pedido #${v.numero} da ${db.config.nomeLoja}: *${brl(t.receita)}*.`,
    '',
    linhasItens(v),
    '',
    'Qualquer dúvida, estou à disposição!',
  ].join('\n')
}

/** abre uma página de orçamento pronta para imprimir ou salvar em PDF */
export function imprimirOrcamento(db: DB, v: Venda) {
  const t = totaisVenda(v)
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
  const linhas = v.itens
    .map((i) => `<tr><td>${esc(i.descricao)}</td><td class="n">${i.qtd}</td><td class="n">${brl(i.precoUnit)}</td><td class="n">${brl(i.qtd * i.precoUnit)}</td></tr>`)
    .join('')
  const extra = [
    v.freteCobrado ? `<tr><td colspan="3">Frete</td><td class="n">${brl(v.freteCobrado)}</td></tr>` : '',
    v.desconto ? `<tr><td colspan="3">Desconto</td><td class="n">-${brl(v.desconto)}</td></tr>` : '',
  ].join('')
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Orçamento #${v.numero} - ${esc(db.config.nomeLoja)}</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#18201d;max-width:720px;margin:32px auto;padding:0 20px}
header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0f766e;padding-bottom:16px;margin-bottom:24px}
h1{margin:0;font-size:26px}.sub{color:#5d6863;margin-top:4px}
table{width:100%;border-collapse:collapse;margin:16px 0}th,td{padding:10px 8px;border-bottom:1px solid #e3e6e4;text-align:left}
th{font-size:13px;color:#5d6863}.n{text-align:right;white-space:nowrap}
tfoot td{font-weight:700;font-size:18px;border-bottom:0;border-top:2px solid #18201d}
.info{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;font-size:14px}.info b{display:block;color:#5d6863;font-weight:600;font-size:12px}
.obs{background:#f4f5f4;padding:12px;border-radius:8px;font-size:14px;white-space:pre-wrap}
footer{margin-top:32px;color:#8a948f;font-size:12px;text-align:center}
@media print{body{margin:0}button{display:none}}
</style></head><body>
<header><div><h1>${esc(db.config.nomeLoja)}</h1><div class="sub">${v.status === 'orcamento' ? 'Orçamento' : 'Pedido'} nº ${v.numero}</div></div>
<div class="sub">${dataBR(v.data)}</div></header>
<div class="info">
<div><b>Cliente</b>${esc(v.cliente || '—')}</div><div><b>Contato</b>${esc(v.contato || '—')}</div>
${v.prazo ? `<div><b>Entrega prevista</b>${dataBR(v.prazo)}</div>` : ''}
${v.status === 'orcamento' ? '<div><b>Validade</b>7 dias</div>' : ''}
</div>
<table><thead><tr><th>Item</th><th class="n">Qtd</th><th class="n">Valor un.</th><th class="n">Total</th></tr></thead>
<tbody>${linhas}${extra}</tbody>
<tfoot><tr><td colspan="3">Total</td><td class="n">${brl(t.receita)}</td></tr></tfoot></table>
${v.obs ? `<div class="obs">${esc(v.obs)}</div>` : ''}
<footer>Peças produzidas sob encomenda em impressão 3D.</footer>
<p style="text-align:center;margin-top:24px"><button onclick="print()" style="padding:10px 20px;font-size:15px;border-radius:8px;border:0;background:#0f766e;color:#fff;cursor:pointer">Imprimir / Salvar PDF</button></p>
<script>setTimeout(()=>print(),400)</script>
</body></html>`
  const w = window.open('', '_blank')
  if (!w) return false
  w.document.write(html)
  w.document.close()
  return true
}
