// Adiciona uma pessoa à equipe de uma loja (só o dono pode).
// Se o e-mail ainda não tem conta, cria a conta já confirmada com a senha informada.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const resp = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false },
    })
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    const { data: quem, error: eUser } = await admin.auth.getUser(token)
    if (eUser || !quem.user) return resp({ erro: 'Sessão inválida. Entre novamente.' }, 401)

    const { loja_id, email, senha } = await req.json()
    const mail = String(email ?? '').trim().toLowerCase()
    if (!loja_id || !/^\S+@\S+\.\S+$/.test(mail)) return resp({ erro: 'Informe um e-mail válido.' }, 400)

    const { data: loja } = await admin.from('g3d_lojas').select('id, dono').eq('id', loja_id).maybeSingle()
    if (!loja || loja.dono !== quem.user.id) return resp({ erro: 'Só o dono da loja pode adicionar pessoas.' }, 403)

    let { data: userId } = await admin.rpc('g3d_user_id_por_email', { p_email: mail })
    let criada = false
    if (!userId) {
      if (!senha || String(senha).length < 10) return resp({ erro: 'Para uma conta nova, defina uma senha com pelo menos 10 caracteres.' }, 400)
      const { data, error } = await admin.auth.admin.createUser({ email: mail, password: String(senha), email_confirm: true })
      if (error || !data.user) return resp({ erro: error?.message ?? 'Não foi possível criar a conta.' }, 400)
      userId = data.user.id
      criada = true
    }
    const { error: eIns } = await admin
      .from('g3d_membros')
      .upsert({ loja_id, user_id: userId, email: mail, papel: 'membro' }, { onConflict: 'loja_id,user_id', ignoreDuplicates: true })
    if (eIns) return resp({ erro: eIns.message }, 400)
    return resp({ ok: true, criada })
  } catch (e) {
    return resp({ erro: String(e) }, 500)
  }
})
