// Administração do site da loja (duex3d.vercel.app/admin).
// A senha é conferida aqui no servidor (hash PBKDF2), com limite de tentativas.
// Depois do login, o navegador recebe um "passe" assinado (HMAC) que vale 12 horas.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const resp = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

const enc = new TextEncoder()
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u))
const deB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const b64url = (u: Uint8Array) => b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

async function pbkdf2(senha: string, salt: Uint8Array, it: number) {
  const k = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it }, k, 256))
}
function iguais(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]
  return d === 0
}
async function hmac(dados: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(Deno.env.get('ADMIN_TOKEN_SEGREDO')!), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(dados))))
}
const HORAS = 12
async function criarPasse(lojaId: string, versao: string) {
  const corpo = b64url(enc.encode(JSON.stringify({ l: lojaId, v: versao, e: Date.now() + HORAS * 3600000 })))
  return `${corpo}.${await hmac(corpo)}`
}
async function lerPasse(passe: string) {
  const [corpo, ass] = (passe || '').split('.')
  if (!corpo || !ass) return null
  const certa = await hmac(corpo)
  if (!iguais(enc.encode(certa), enc.encode(ass))) return null
  try {
    const d = JSON.parse(new TextDecoder().decode(deB64(corpo.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((corpo.length + 3) % 4))))
    if (!d.e || d.e < Date.now()) return null
    return d as { l: string; v: string; e: number }
  } catch {
    return null
  }
}

const txt = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max)
const num = (v: unknown, min = 0, max = 1e7) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : 0 }
const uid = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12)
const STATUS = ['orcamento', 'producao', 'pronto', 'entregue', 'cancelado']
const SITE_VAZIO = { publicado: false, fotos: [] as string[], descricao: '', precoPromo: 0, destaque: false, cores: '', prazo: '', ordem: 0 }
const BUCKET = 'g3d-fotos'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return resp({ erro: 'Método não permitido' }, 405)
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  try {
    const corpo = await req.json().catch(() => ({}))
    const acao = String(corpo.acao || '')
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'desconhecido'

    /* ---------------- login ---------------- */
    if (acao === 'login') {
      const slug = txt(corpo.slug, 40).toLowerCase()
      const { data: loja } = await db.from('g3d_lojas').select('id').eq('slug', slug).maybeSingle()
      if (!loja) return resp({ erro: 'Senha incorreta.' }, 401)
      // bloqueio: conta os erros desde o último acesso certo, nos últimos 15 minutos.
      // Endereços mudam fácil (redes móveis, ataques distribuídos), então o limite principal é por loja.
      const desde = new Date(Date.now() - 15 * 60000).toISOString()
      const { data: tent } = await db.from('g3d_admin_tentativas').select('ip, ok, quando').eq('loja_id', loja.id).gte('quando', desde).order('quando')
      const lista = tent ?? []
      const ultimoOk = lista.map((t) => t.ok).lastIndexOf(true)
      const erros = lista.slice(ultimoOk + 1)
      const rede = (x: string) => (x.includes('.') ? x.split('.').slice(0, 3).join('.') : x.split(':').slice(0, 4).join(':'))
      const errosRede = erros.filter((t) => rede(String(t.ip)) === rede(ip)).length
      if (erros.length >= 10 || errosRede >= 5) {
        const desbloqueia = new Date(Date.parse(erros[erros.length - 1].quando) + 15 * 60000)
        const min = Math.max(1, Math.ceil((desbloqueia.getTime() - Date.now()) / 60000))
        return resp({ erro: `Muitas tentativas erradas. Por segurança, o login está bloqueado por ${min} minuto${min === 1 ? '' : 's'}.` }, 429)
      }
      const { data: cfg } = await db.from('g3d_admin_site').select('senha_hash, salt, iteracoes, atualizado_em').eq('loja_id', loja.id).maybeSingle()
      const senha = String(corpo.senha ?? '').slice(0, 200)
      let ok = false
      if (cfg) ok = iguais(await pbkdf2(senha, deB64(cfg.salt), cfg.iteracoes), deB64(cfg.senha_hash))
      await db.from('g3d_admin_tentativas').insert({ loja_id: loja.id, ip, ok })
      // limpeza de registros antigos
      await db.from('g3d_admin_tentativas').delete().lt('quando', new Date(Date.now() - 7 * 86400000).toISOString())
      if (!ok) {
        // atraso que cresce a cada erro, para atrapalhar quem tenta adivinhar
        await new Promise((r) => setTimeout(r, 600 + erros.length * 400))
        return resp({ erro: 'Senha incorreta.' }, 401)
      }
      // a versão da senha entra no passe: trocar a senha derruba os acessos antigos
      return resp({ ok: true, passe: await criarPasse(loja.id, String(cfg!.atualizado_em)), validade: HORAS })
    }

    /* ---------------- daqui para baixo, só com passe válido ---------------- */
    const passe = await lerPasse(req.headers.get('x-admin-token') || '')
    if (!passe) return resp({ erro: 'Sessão expirada. Entre de novo.', sair: true }, 401)
    const lojaId = passe.l
    const { data: cfgSenha } = await db.from('g3d_admin_site').select('atualizado_em, salt, senha_hash, iteracoes').eq('loja_id', lojaId).maybeSingle()
    if (!cfgSenha || String(cfgSenha.atualizado_em) !== passe.v) return resp({ erro: 'A senha mudou. Entre de novo.', sair: true }, 401)

    const ler = async (colecao: string, id: string) => {
      const { data } = await db.from('g3d_registros').select('dados').eq('loja_id', lojaId).eq('colecao', colecao).eq('id', id).maybeSingle()
      return data?.dados as Record<string, unknown> | undefined
    }
    const gravar = async (colecao: string, id: string, dados: unknown) => {
      const { error } = await db.from('g3d_registros').upsert({ loja_id: lojaId, colecao, id, dados, atualizado_por: null })
      if (error) throw error
    }

    if (acao === 'dados') {
      const { data: regs, error } = await db.from('g3d_registros').select('colecao, id, dados').eq('loja_id', lojaId).in('colecao', ['config', 'produtos', 'vendas', 'canais'])
      if (error) throw error
      const cfg = (regs ?? []).find((r) => r.colecao === 'config')?.dados as Record<string, unknown> | undefined
      const produtos = (regs ?? []).filter((r) => r.colecao === 'produtos').map((r) => {
        const p = r.dados as Record<string, unknown>
        return { id: r.id, nome: p.nome ?? '', categoria: p.categoria ?? '', preco: p.preco ?? 0, site: { ...SITE_VAZIO, ...((p.site as object) || {}) } }
      })
      const canais = Object.fromEntries((regs ?? []).filter((r) => r.colecao === 'canais').map((r) => [r.id, (r.dados as { nome?: string }).nome ?? '']))
      const vendas = (regs ?? []).filter((r) => r.colecao === 'vendas').map((r) => {
        const v = r.dados as Record<string, unknown>
        const itens = ((v.itens as Record<string, unknown>[]) || []).map((i) => ({ descricao: i.descricao, qtd: i.qtd, precoUnit: i.precoUnit }))
        return {
          id: r.id, numero: v.numero, data: v.data, criadoEm: v.criadoEm ?? '', cliente: v.cliente, contato: v.contato, status: v.status, pago: !!v.pago,
          obs: v.obs ?? '', origem: v.origem ?? '', canal: canais[String(v.canalId)] ?? '', itens,
          freteCobrado: v.freteCobrado ?? 0, desconto: v.desconto ?? 0, prazo: v.prazo ?? '',
        }
      }).sort((a, b) => Number(b.numero) - Number(a.numero)).slice(0, 400)
      return resp({ ok: true, nomeLoja: cfg?.nomeLoja ?? '', site: cfg?.site ?? {}, produtos, vendas })
    }

    if (acao === 'salvarSite') {
      const s = corpo.site || {}
      const campos = ['whatsapp', 'instagram', 'cidade', 'emailNotificacao', 'titulo', 'subtitulo', 'sobre', 'entrega', 'pagamento', 'prazoPadrao', 'aviso']
      const cfg = (await ler('config', 'config')) || {}
      const site = { ...((cfg.site as object) || {}) } as Record<string, string>
      for (const c of campos) if (c in s) site[c] = txt(s[c], c === 'sobre' ? 1500 : 200)
      await gravar('config', 'config', { ...cfg, site })
      return resp({ ok: true, site })
    }

    if (acao === 'salvarProduto') {
      const p = corpo.produto || {}
      const id = p.id ? txt(p.id, 60) : uid()
      const atual = (await ler('produtos', id)) || {
        id, materiais: [], impressoraId: '', horas: 0, minutosTrabalho: 0, insumos: [], extras: 0,
      }
      const s = p.site || {}
      const fotos = (Array.isArray(s.fotos) ? s.fotos : []).filter((u: unknown) => typeof u === 'string' && u.includes(`/${BUCKET}/${lojaId}/`)).slice(0, 10)
      const preco = num(p.preco)
      let promo = num(s.precoPromo)
      if (promo >= preco) promo = 0
      const novo = {
        ...atual,
        id,
        nome: txt(p.nome, 120) || 'Produto sem nome',
        categoria: txt(p.categoria, 60),
        preco,
        site: {
          ...SITE_VAZIO, ...((atual.site as object) || {}),
          publicado: !!s.publicado, destaque: !!s.destaque, fotos,
          descricao: txt(s.descricao, 3000), precoPromo: promo, cores: txt(s.cores, 300), prazo: txt(s.prazo, 80), ordem: Math.round(num(s.ordem, -999, 999)),
        },
      }
      await gravar('produtos', id, novo)
      return resp({ ok: true, produto: { id, nome: novo.nome, categoria: novo.categoria, preco: novo.preco, site: novo.site } })
    }

    if (acao === 'excluirProduto') {
      const id = txt(corpo.id, 60)
      const atual = await ler('produtos', id)
      if (!atual) return resp({ erro: 'Produto não encontrado.' }, 404)
      const fotos = ((atual.site as { fotos?: string[] })?.fotos || []).map((u) => u.split(`/${BUCKET}/`)[1]).filter(Boolean)
      if (fotos.length) await db.storage.from(BUCKET).remove(fotos.map((f) => decodeURIComponent(f)))
      await db.from('g3d_registros').delete().eq('loja_id', lojaId).eq('colecao', 'produtos').eq('id', id)
      return resp({ ok: true })
    }

    if (acao === 'atualizarPedido') {
      const id = txt(corpo.id, 60)
      const v = await ler('vendas', id)
      if (!v) return resp({ erro: 'Pedido não encontrado.' }, 404)
      const mud: Record<string, unknown> = {}
      if (STATUS.includes(corpo.status)) mud.status = corpo.status
      if (typeof corpo.pago === 'boolean') mud.pago = corpo.pago
      await gravar('vendas', id, { ...v, ...mud })
      return resp({ ok: true })
    }

    if (acao === 'urlFoto') {
      const produtoId = txt(corpo.produtoId, 60).replace(/[^a-zA-Z0-9_-]/g, '') || 'novo'
      const ext = corpo.tipo === 'image/jpeg' ? 'jpg' : 'webp'
      const caminho = `${lojaId}/${produtoId}/${Date.now().toString(36)}${uid().slice(0, 4)}.${ext}`
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(caminho)
      if (error) throw error
      return resp({ ok: true, url: data.signedUrl, publica: db.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl })
    }

    if (acao === 'apagarFoto') {
      const url = txt(corpo.url, 500)
      const caminho = url.split(`/${BUCKET}/`)[1]
      if (caminho && decodeURIComponent(caminho).startsWith(lojaId + '/')) await db.storage.from(BUCKET).remove([decodeURIComponent(caminho)])
      return resp({ ok: true })
    }

    if (acao === 'trocarSenha') {
      const atual = String(corpo.atual ?? ''), nova = String(corpo.nova ?? '')
      if (!iguais(await pbkdf2(atual, deB64(cfgSenha.salt), cfgSenha.iteracoes), deB64(cfgSenha.senha_hash))) return resp({ erro: 'A senha atual está errada.' }, 400)
      if (nova.length < 8) return resp({ erro: 'A nova senha precisa ter pelo menos 8 caracteres.' }, 400)
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const quando = new Date().toISOString()
      await db.from('g3d_admin_site').update({ senha_hash: b64(await pbkdf2(nova, salt, 210000)), salt: b64(salt), iteracoes: 210000, atualizado_em: quando }).eq('loja_id', lojaId)
      const { data: nv } = await db.from('g3d_admin_site').select('atualizado_em').eq('loja_id', lojaId).single()
      return resp({ ok: true, passe: await criarPasse(lojaId, String(nv!.atualizado_em)) })
    }

    if (acao === 'inscreverPush') {
      const sub = corpo.inscricao || {}
      const endpoint = txt(sub.endpoint, 1000)
      if (!/^https:\/\//.test(endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return resp({ erro: 'Inscrição inválida.' }, 400)
      const { data: loja } = await db.from('g3d_lojas').select('dono').eq('id', lojaId).single()
      const { error } = await db.from('g3d_push').upsert({ endpoint, loja_id: lojaId, user_id: loja!.dono, p256dh: txt(sub.keys.p256dh, 200), auth: txt(sub.keys.auth, 100), aparelho: txt(corpo.aparelho, 40) || 'site' })
      if (error) throw error
      return resp({ ok: true })
    }

    if (acao === 'situacaoPush') {
      const { data } = await db.from('g3d_push').select('endpoint').eq('loja_id', lojaId).eq('endpoint', txt(corpo.endpoint, 1000)).maybeSingle()
      return resp({ ok: true, ativo: !!data })
    }

    if (acao === 'removerPush') {
      await db.from('g3d_push').delete().eq('loja_id', lojaId).eq('endpoint', txt(corpo.endpoint, 1000))
      return resp({ ok: true })
    }

    return resp({ erro: 'Ação desconhecida.' }, 400)
  } catch (e) {
    console.error(e)
    return resp({ erro: 'Erro no servidor. Tente de novo.' }, 500)
  }
})
