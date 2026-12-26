// Pedidos personalizados do site. Qualquer pessoa cria; ver, mudar e apagar só com o passe do admin
// (o mesmo que a função g3d-admin-site entrega depois de conferir a senha).
import { createClient } from 'npm:@supabase/supabase-js@2.49.4'
import webpush from 'npm:web-push@3.6.7'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const resp = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
const txt = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max)
const dig = (v: unknown) => String(v ?? '').replace(/\D/g, '')
const enc = new TextEncoder()
const FOTO = /^(\d{4}-\d{2}-\d{2})_([0-9a-f-]{36})$/
const arquivo = (id: string) => id.replace(FOTO, '$1/$2.jpg')
const STATUS = ['novo', 'producao', 'pronto', 'entregue', 'cancelado']

function cpfValido(c: string) {
  if (!/^\d{11}$/.test(c) || /^(\d)\1+$/.test(c)) return false
  const d = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); return ((s * 10) % 11) % 10 }
  return d(9) === +c[9] && d(10) === +c[10]
}
const deB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0))
async function lerPasse(passe: string) {
  try {
    const [corpo, ass] = passe.split('.')
    if (!corpo || !ass) return null
    const k = await crypto.subtle.importKey('raw', enc.encode(Deno.env.get('ADMIN_TOKEN_SEGREDO')!), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
    if (!(await crypto.subtle.verify('HMAC', k, deB64url(ass), enc.encode(corpo)))) return null
    const d = JSON.parse(new TextDecoder().decode(deB64url(corpo)))
    return d.e > Date.now() ? (d as { l: string; v: string }) : null
  } catch { return null }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return resp({ erro: 'Método não permitido' }, 405)
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const tab = () => db.from('duex_personalizados')
  try {
    const c = await req.json().catch(() => ({}))

    if (c.acao === 'criar') {
      const p = {
        nome: txt(c.nome, 80), whatsapp: txt(c.whatsapp, 30), cpf: dig(c.cpf), cep: dig(c.cep).slice(0, 8),
        rua: txt(c.rua, 160), bairro: txt(c.bairro, 80), cidade: txt(c.cidade, 80), produto: txt(c.produto, 100),
        quantidade: Math.min(200, Math.max(1, Math.round(Number(c.quantidade)) || 1)), detalhes: txt(c.detalhes, 1000),
      }
      const lista = (v: unknown) => (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && FOTO.test(x)).slice(0, 4)
      const fotos_produto = lista(c.fotosProduto), fotos_exemplo = lista(c.fotosExemplo)
      const tel = dig(p.whatsapp)
      if (p.nome.length < 2) return resp({ erro: 'Informe seu nome.' }, 400)
      if (tel.length < 10 || tel.length > 13) return resp({ erro: 'Informe um WhatsApp válido, com DDD.' }, 400)
      if (!cpfValido(p.cpf)) return resp({ erro: 'Confira o CPF.' }, 400)
      if (p.rua.length < 4 || p.cidade.length < 2) return resp({ erro: 'Informe o endereço.' }, 400)
      if (p.produto.length < 2) return resp({ erro: 'Informe o nome do produto.' }, 400)
      if (!fotos_produto.length) return resp({ erro: 'Mande a foto do produto.' }, 400)

      const { data: loja } = await db.from('g3d_lojas').select('id').eq('slug', txt(c.slug, 40).toLowerCase()).maybeSingle()
      if (!loja) return resp({ erro: 'Loja não encontrada.' }, 404)
      const { data: rec, error: e0 } = await tab().select('whatsapp, criado_em').eq('loja_id', loja.id).gte('criado_em', new Date(Date.now() - 600000).toISOString())
      if (e0) throw e0
      if (rec!.filter((r) => dig(r.whatsapp).slice(-9) === tel.slice(-9)).length >= 3 || rec!.length >= 40)
        return resp({ erro: 'Recebemos muitos pedidos seguidos. Aguarde alguns minutos ou chame no WhatsApp.' }, 429)

      const { data: novo, error } = await tab().insert({ ...p, loja_id: loja.id, fotos_produto, fotos_exemplo }).select('numero').single()
      if (error) throw error

      // aviso no celular da loja: sem CPF nem endereço. Falhar aqui não cancela o pedido.
      try {
        const pub = Deno.env.get('VAPID_PUBLIC_KEY'), priv = Deno.env.get('VAPID_PRIVATE_KEY')
        if (pub && priv) {
          webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') || 'mailto:loja@example.com', pub, priv)
          const { data: subs } = await db.from('g3d_push').select('endpoint, p256dh, auth').eq('loja_id', loja.id)
          const msg = JSON.stringify({ titulo: `Pedido personalizado P${novo.numero}`, corpo: `${p.nome}: ${p.quantidade}× ${p.produto}`, url: '/admin', tag: `perso-${novo.numero}` })
          await Promise.allSettled((subs ?? []).map((s) => webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, msg, { TTL: 86400, urgency: 'high' })))
        }
      } catch (e) { console.error('push', (e as Error).message) }
      return resp({ ok: true, numero: `P${novo.numero}` })
    }

    /* ---------- daqui para baixo, só o admin ---------- */
    const passe = await lerPasse(req.headers.get('x-admin-token') || '')
    if (!passe) return resp({ erro: 'Sessão expirada. Entre de novo.', sair: true }, 401)
    const { data: cfg } = await db.from('g3d_admin_site').select('atualizado_em').eq('loja_id', passe.l).maybeSingle()
    if (!cfg || String(cfg.atualizado_em) !== passe.v) return resp({ erro: 'A senha mudou. Entre de novo.', sair: true }, 401)

    if (c.acao === 'listar') {
      const { data, error } = await tab().select('*').eq('loja_id', passe.l).order('numero', { ascending: false }).limit(300)
      if (error) throw error
      return resp({ ok: true, pedidos: data })
    }
    const id = String(c.id || '')
    if (!/^[0-9a-f-]{36}$/.test(id)) return resp({ erro: 'Pedido inválido.' }, 400)
    if (c.acao === 'atualizar') {
      const m: Record<string, unknown> = {}
      if (STATUS.includes(c.status)) m.status = c.status
      if ('valor' in c) { const v = Number(c.valor); m.valor = c.valor === null ? null : Number.isFinite(v) && v >= 0 && v < 1e6 ? v : undefined }
      if (!Object.keys(m).length || m.valor === undefined && 'valor' in m) return resp({ erro: 'Valor inválido.' }, 400)
      const { error } = await tab().update(m).eq('id', id).eq('loja_id', passe.l)
      if (error) throw error
      return resp({ ok: true })
    }
    if (c.acao === 'apagar') {
      const { data, error } = await tab().delete().eq('id', id).eq('loja_id', passe.l).select('fotos_produto, fotos_exemplo')
      if (error) throw error
      const fs = (data ?? []).flatMap((x) => [...x.fotos_produto, ...x.fotos_exemplo]).map(arquivo)
      if (fs.length) await db.storage.from('duex-pedidos-fotos').remove(fs)
      return resp({ ok: true })
    }
    return resp({ erro: 'Ação desconhecida.' }, 400)
  } catch (e) {
    console.error((e as Error).message)
    return resp({ erro: 'Não deu para completar agora. Tente de novo.' }, 500)
  }
})
