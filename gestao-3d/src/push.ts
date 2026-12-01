import { supabase } from './supabase'

// chave pública VAPID (a privada fica só no servidor, como segredo da função)
const VAPID_PUBLICA = 'BJB3yV3kzQ1W8Zyis8VAVnjmVHNRR59w5cKUB32lLxPo30FZwNJE3fUPpbq-ljY_9nYfhYnAhUN-wNUcdLmNHLY'

export const pushSuportado = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** iPhone/iPad só recebem notificação com o app instalado na tela inicial */
export const precisaInstalarNoIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone)

export async function registrarSW() {
  if (!('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register('./sw.js', { scope: './' })
  } catch {
    return null
  }
}

const b64 = (s: string) => {
  const pad = '='.repeat((4 - (s.length % 4)) % 4)
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export async function situacaoPush(lojaId: string): Promise<'ativo' | 'inativo' | 'bloqueado' | 'sem-suporte'> {
  if (!pushSuportado()) return 'sem-suporte'
  if (Notification.permission === 'denied') return 'bloqueado'
  const reg = await navigator.serviceWorker.getRegistration('./')
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return 'inativo'
  const { data } = await supabase.from('g3d_push').select('endpoint').eq('endpoint', sub.endpoint).eq('loja_id', lojaId).maybeSingle()
  return data ? 'ativo' : 'inativo'
}

export async function ativarPush(lojaId: string) {
  if (!pushSuportado()) throw new Error('Este navegador não aceita notificações. No iPhone, instale o app na tela inicial e abra por ele.')
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('Permissão negada. Libere as notificações deste site nas configurações do navegador/celular.')
  const reg = (await registrarSW()) ?? (await navigator.serviceWorker.ready)
  await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLICA) }))
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
  const { data: u } = await supabase.auth.getUser()
  const aparelho = /android/i.test(navigator.userAgent) ? 'Android' : /iphone|ipad/i.test(navigator.userAgent) ? 'iPhone' : /mac/i.test(navigator.userAgent) ? 'Mac' : /windows/i.test(navigator.userAgent) ? 'Windows' : 'Navegador'
  const { error } = await supabase.from('g3d_push').upsert({ endpoint: j.endpoint, loja_id: lojaId, user_id: u.user!.id, p256dh: j.keys.p256dh, auth: j.keys.auth, aparelho })
  if (error) throw error
}

export async function desativarPush() {
  const reg = await navigator.serviceWorker.getRegistration('./')
  const sub = await reg?.pushManager.getSubscription()
  if (sub) {
    await supabase.from('g3d_push').delete().eq('endpoint', sub.endpoint)
    await sub.unsubscribe()
  }
}
