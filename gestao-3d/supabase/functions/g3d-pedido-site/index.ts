// Recebe um pedido do site da loja: confere tudo no servidor (preços, produtos publicados, limites),
// cria o pedido no sistema (status "Orçamento", origem "site") e avisa a loja por notificação push e e-mail.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4'
import webpush from 'npm:web-push@3.6.7'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const resp = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

type Material = { filamentoId: string; gramas: number }
type UsoInsumo = { insumoId: string; qtd: number }
type Produto = {
  id: string; nome: string; preco: number; materiais?: Material[]; impressoraId?: string; horas?: number
  minutosTrabalho?: number; insumos?: UsoInsumo[]; extras?: number
  site?: { publicado?: boolean; precoPromo?: number; cores?: string }
}
type Cfg = Record<string, number> & { site?: { whatsapp?: string; emailNotificacao?: string }; nomeLoja?: string }

const txt = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max)
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function hojeBR() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  return p // yyyy-mm-dd
}

// mesmo cálculo de custo do sistema (calc.ts → custoProducao)
function custo(cfg: Cfg, fils: Map<string, { precoKg: number }>, imps: Map<string, { watts: number; custoHora: number }>, ins: Map<string, { precoUnit: number }>, p: Produto) {
  const imp = p.impressoraId ? imps.get(p.impressoraId) : undefined
  const watts = imp ? imp.watts : cfg.impressoraWatts || 0
  const custoHora = imp ? imp.custoHora : cfg.custoHoraMaquina || 0
  const horas = p.horas || 0
  const material = (p.materiais || []).reduce((s, m) => s + ((m.gramas || 0) / 1000) * (fils.get(m.filamentoId)?.precoKg || 0), 0)
  const energia = horas * (watts / 1000) * (cfg.kwhPreco || 0)
  const maquina = horas * custoHora
  const falha = (material + energia + maquina) * ((cfg.taxaFalhaPct || 0) / 100)
  const trabalho = ((p.minutosTrabalho || 0) / 60) * (cfg.valorHoraTrabalho || 0)
  const insumos = (p.insumos || []).reduce((s, u) => s + (u.qtd || 0) * (ins.get(u.insumoId)?.precoUnit || 0), 0)
  return material + energia + maquina + falha + trabalho + insumos + (p.extras || 0)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return resp({ erro: 'Método não permitido' }, 405)
  try {
    const corpo = await req.json().catch(() => null)
    if (!corpo) return resp({ erro: 'Pedido inválido.' }, 400)
    const slug = txt(corpo.slug, 40).toLowerCase()
    const nome = txt(corpo.cliente?.nome, 80)
    const whats = txt(corpo.cliente?.whatsapp, 30)
    const digitos = whats.replace(/\D/g, '')
    const entrega = corpo.cliente?.entrega === 'entrega' ? 'entrega' : 'retirada'
    const endereco = txt(corpo.cliente?.endereco, 300)
    const obs = txt(corpo.cliente?.obs, 600)
    const itensIn = Array.isArray(corpo.itens) ? corpo.itens.slice(0, 30) : []

    if (nome.length < 2) return resp({ erro: 'Informe seu nome.' }, 400)
    if (digitos.length < 10 || digitos.length > 13) return resp({ erro: 'Informe um WhatsApp válido, com DDD.' }, 400)
    if (entrega === 'entrega' && endereco.length < 5) return resp({ erro: 'Informe o endereço de entrega.' }, 400)
    if (!itensIn.length) return resp({ erro: 'Seu carrinho está vazio.' }, 400)

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
    const { data: loja } = await db.from('g3d_lojas').select('id, nome, dono').eq('slug', slug).maybeSingle()
    if (!loja) return resp({ erro: 'Loja não encontrada.' }, 404)

    // limites contra abuso: 3 pedidos por telefone em 10 min, 15 pedidos da loja por minuto
    const agora = Date.now()
    const { data: recentes } = await db
      .from('g3d_registros')
      .select('contato:dados->>contato, criadoEm:dados->>criadoEm')
      .eq('loja_id', loja.id).eq('colecao', 'vendas').eq('dados->>origem', 'site')
      .gte('dados->>criadoEm', new Date(agora - 10 * 60000).toISOString())
    const doTel = (recentes ?? []).filter((r) => String(r.contato ?? '').replace(/\D/g, '').endsWith(digitos.slice(-9))).length
    const ultimoMin = (recentes ?? []).filter((r) => r.criadoEm && Date.parse(r.criadoEm) > agora - 60000).length
    if (doTel >= 3 || ultimoMin >= 15) return resp({ erro: 'Recebemos muitos pedidos seguidos. Aguarde alguns minutos ou fale com a gente pelo WhatsApp.' }, 429)

    const { data: regs, error: eRegs } = await db
      .from('g3d_registros').select('colecao, id, dados')
      .eq('loja_id', loja.id).in('colecao', ['config', 'produtos', 'filamentos', 'impressoras', 'insumos', 'canais'])
    if (eRegs) throw eRegs
    const de = (c: string) => (regs ?? []).filter((r) => r.colecao === c)
    const cfg = (de('config')[0]?.dados ?? {}) as Cfg
    const produtos = new Map(de('produtos').map((r) => [r.id, r.dados as Produto]))
    const fils = new Map(de('filamentos').map((r) => [r.id, r.dados]))
    const imps = new Map(de('impressoras').map((r) => [r.id, r.dados]))
    const ins = new Map(de('insumos').map((r) => [r.id, r.dados]))

    const itens = []
    for (const it of itensIn) {
      const p = produtos.get(txt(it?.produtoId, 60))
      if (!p || p.site?.publicado !== true) return resp({ erro: 'Um dos produtos não está mais disponível. Atualize a página.' }, 409)
      const qtd = Math.floor(Number(it.qtd))
      if (!(qtd >= 1 && qtd <= 200)) return resp({ erro: 'Quantidade inválida.' }, 400)
      const promo = Number(p.site?.precoPromo || 0)
      const precoUnit = promo > 0 && promo < p.preco ? promo : Number(p.preco || 0)
      const cor = txt(it.cor, 40)
      const coresOk = (p.site?.cores || '').split(/[,;\n]/).map((c) => c.trim().toLowerCase()).filter(Boolean)
      const corFinal = cor && (coresOk.length === 0 || coresOk.includes(cor.toLowerCase())) ? cor : ''
      itens.push({
        id: crypto.randomUUID().slice(0, 12),
        produtoId: p.id,
        descricao: p.nome + (corFinal ? ` (${corFinal})` : ''),
        qtd,
        precoUnit,
        materiais: (p.materiais || []).map((m) => ({ ...m })),
        impressoraId: p.impressoraId || '',
        horas: p.horas || 0,
        minutosTrabalho: p.minutosTrabalho || 0,
        insumos: (p.insumos || []).map((u) => ({ ...u })),
        extras: p.extras || 0,
        custoUnit: custo(cfg, fils as never, imps as never, ins as never, p),
      })
    }
    const total = itens.reduce((s, i) => s + i.qtd * i.precoUnit, 0)

    // canal "Site" (criado na primeira venda, sem taxa)
    let canal = de('canais').map((r) => r.dados as { id: string; nome: string; taxaPct: number; taxaFixa: number }).find((c) => c.nome?.trim().toLowerCase() === 'site')
    if (!canal) {
      canal = { id: 'site', nome: 'Site', taxaPct: 0, taxaFixa: 0 }
      await db.from('g3d_registros').upsert({ loja_id: loja.id, colecao: 'canais', id: 'site', dados: canal })
    }

    const { data: nums } = await db.from('g3d_registros').select('n:dados->>numero').eq('loja_id', loja.id).eq('colecao', 'vendas')
    const numero = (nums ?? []).reduce((m, r) => Math.max(m, Number(r.n) || 0), 0) + 1

    const linhasObs = [
      entrega === 'entrega' ? `Entrega: ${endereco}` : 'Retirada no local',
      obs ? `Obs. do cliente: ${obs}` : '',
      'Pedido feito pelo site',
    ].filter(Boolean)
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 14)
    const venda = {
      id, numero, data: hojeBR(), prazo: '', cliente: nome, contato: whats, canalId: canal.id,
      taxaPct: canal.taxaPct || 0, taxaFixa: canal.taxaFixa || 0, impostoPct: cfg.impostoPct || 0,
      itens, freteCobrado: 0, custoEnvio: 0, desconto: 0, status: 'orcamento', pago: false,
      obs: linhasObs.join('\n'), origem: 'site', criadoEm: new Date().toISOString(),
    }
    const { error: eIns } = await db.from('g3d_registros').insert({ loja_id: loja.id, colecao: 'vendas', id, dados: venda, atualizado_por: null })
    if (eIns) throw eIns

    // ---- avisos para a loja (falhas aqui não cancelam o pedido) ----
    const resumo = itens.map((i) => `${i.qtd}× ${i.descricao}`).join(', ')
    const avisos = { push: 0, email: false }
    try {
      const pub = Deno.env.get('VAPID_PUBLIC_KEY'), priv = Deno.env.get('VAPID_PRIVATE_KEY')
      if (pub && priv) {
        webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') || 'mailto:loja@example.com', pub, priv)
        const { data: subs } = await db.from('g3d_push').select('endpoint, p256dh, auth').eq('loja_id', loja.id)
        const payload = JSON.stringify({ titulo: `🛒 Novo pedido #${numero} pelo site`, corpo: `${nome} · ${brl(total)}\n${resumo}`.slice(0, 240), url: '#vendas?q=' + numero, tag: 'pedido-' + id })
        await Promise.all((subs ?? []).map(async (s) => {
          try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400, urgency: 'high' })
            avisos.push++
          } catch (e) {
            const code = (e as { statusCode?: number }).statusCode
            if (code === 404 || code === 410) await db.from('g3d_push').delete().eq('endpoint', s.endpoint)
          }
        }))
      }
    } catch (e) {
      console.error('push', e)
    }
    try {
      const chave = Deno.env.get('RESEND_API_KEY')
      if (chave) {
        let para = cfg.site?.emailNotificacao || ''
        if (!para) {
          const { data: dono } = await db.auth.admin.getUserById(loja.dono)
          para = dono.user?.email || ''
        }
        if (para) {
          const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
          const html = `<h2>Novo pedido #${numero} pelo site</h2>
<p><b>Cliente:</b> ${esc(nome)}<br><b>WhatsApp:</b> ${esc(whats)}<br><b>${entrega === 'entrega' ? 'Entrega' : 'Retirada no local'}</b>${entrega === 'entrega' ? ': ' + esc(endereco) : ''}</p>
<ul>${itens.map((i) => `<li>${i.qtd}× ${esc(i.descricao)} — ${brl(i.qtd * i.precoUnit)}</li>`).join('')}</ul>
<p><b>Total: ${brl(total)}</b></p>${obs ? `<p><b>Observações:</b> ${esc(obs)}</p>` : ''}
<p>O pedido já está no sistema, em Vendas, como Orçamento.</p>`
          const r = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ from: Deno.env.get('EMAIL_REMETENTE') || 'Loja <onboarding@resend.dev>', to: [para], subject: `Novo pedido #${numero} — ${nome} — ${brl(total)}`, html }),
          })
          avisos.email = r.ok
          if (!r.ok) console.error('email', r.status, await r.text())
        }
      }
    } catch (e) {
      console.error('email', e)
    }

    return resp({
      ok: true,
      numero,
      total,
      itens: itens.map((i) => ({ descricao: i.descricao, qtd: i.qtd, precoUnit: i.precoUnit })),
      whatsapp: cfg.site?.whatsapp || '',
      avisos,
    })
  } catch (e) {
    console.error(e)
    return resp({ erro: 'Não foi possível registrar o pedido agora. Tente de novo ou chame no WhatsApp.' }, 500)
  }
})
