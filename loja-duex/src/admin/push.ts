import { chamar } from './api'

const VAPID = 'BJB3yV3kzQ1W8Zyis8VAVnjmVHNRR59w5cKUB32lLxPo30FZwNJE3fUPpbq-ljY_9nYfhYnAhUN-wNUcdLmNHLY'
const b64 = (s: string) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const abertoPeloIcone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const temSuporte = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

async function registro() {
  return (await navigator.serviceWorker.getRegistration('/admin')) ?? (await navigator.serviceWorker.register('/sw-admin.js', { scope: '/admin' }))
}

export async function situacao(): Promise<'ativo' | 'inativo' | 'bloqueado' | 'sem-suporte'> {
  if (!temSuporte()) return 'sem-suporte'
  if (Notification.permission === 'denied') return 'bloqueado'
  const reg = await navigator.serviceWorker.getRegistration('/admin')
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return 'inativo'
  const r = await chamar<{ ativo: boolean }>('situacaoPush', { endpoint: sub.endpoint })
  return r.ativo ? 'ativo' : 'inativo'
}

export async function ativar() {
  if (!temSuporte()) throw new Error(ehIOS() ? 'No iPhone, primeiro adicione o admin à Tela de Início e abra pelo ícone.' : 'Este navegador não aceita notificações.')
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('Permissão negada. Libere as notificações nos Ajustes do celular e tente de novo.')
  const reg = await registro()
  await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) }))
  const aparelho = ehIOS() ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Computador'
  await chamar('inscreverPush', { inscricao: sub.toJSON(), aparelho })
}

export async function desativar() {
  const reg = await navigator.serviceWorker.getRegistration('/admin')
  const sub = await reg?.pushManager.getSubscription()
  if (sub) {
    await chamar('removerPush', { endpoint: sub.endpoint }).catch(() => {})
    await sub.unsubscribe()
  }
}
