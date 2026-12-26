// Fotos que os clientes mandam na página "Personalizar".
// Ficam num bucket privado; só abre quem tem o link (código impossível de adivinhar). Apagadas depois de 45 dias.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4'

const BUCKET = 'duex-pedidos-fotos'
const DIAS = 45
const LIMITE_DIA = 200
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}
const resp = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const ID = /^(\d{4}-\d{2}-\d{2})_([0-9a-f-]{36})$/
const caminho = (id: string) => { const m = ID.exec(id); return m ? `${m[1]}/${m[2]}.jpg` : '' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const fotos = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } }).storage.from(BUCKET)
  try {
    if (req.method === 'GET') {
      const c = caminho(new URL(req.url).searchParams.get('id') || '')
      const { data } = c ? await fotos.createSignedUrl(c, 600) : { data: null }
      if (!data) return new Response('Foto não encontrada. Ela pode ter sido apagada.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
      return new Response(null, { status: 302, headers: { Location: data.signedUrl, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })
    }
    const corpo = await req.json().catch(() => ({}))
    if (corpo.acao === 'apagar') {
      const c = caminho(String(corpo.id || ''))
      if (c) await fotos.remove([c])
      return resp({ ok: true })
    }
    if (corpo.acao !== 'enviar') return resp({ erro: 'Pedido inválido.' }, 400)

    const hoje = new Date().toISOString().slice(0, 10)
    const { data: deHoje, error: e1 } = await fotos.list(hoje, { limit: LIMITE_DIA })
    if (e1) throw e1
    if ((deHoje?.length ?? 0) >= LIMITE_DIA) return resp({ erro: 'Muitas fotos hoje. Mande a sua pelo WhatsApp.' }, 429)

    // limpeza das pastas vencidas
    const corte = new Date(Date.now() - DIAS * 864e5).toISOString().slice(0, 10)
    const { data: pastas } = await fotos.list('', { limit: 100, sortBy: { column: 'name', order: 'asc' } })
    for (const p of (pastas ?? []).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.name) && x.name < corte).slice(0, 3)) {
      const { data: velhas } = await fotos.list(p.name, { limit: LIMITE_DIA })
      if (velhas?.length) await fotos.remove(velhas.map((f) => `${p.name}/${f.name}`))
    }

    const id = `${hoje}_${crypto.randomUUID()}`
    const { data, error } = await fotos.createSignedUploadUrl(caminho(id))
    if (error) throw error
    return resp({ ok: true, id, url: data.signedUrl })
  } catch (e) {
    console.error(e)
    return resp({ erro: 'Não deu para receber a foto agora.' }, 500)
  }
})
