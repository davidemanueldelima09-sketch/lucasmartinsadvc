// Service worker do admin da Duex: mostra a notificação de pedido novo (não guarda páginas em cache).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { titulo: 'Duex 3D', corpo: e.data ? e.data.text() : '' } }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Novo pedido', {
    body: d.corpo || '',
    icon: '/img/icon-192-v2.png',
    badge: '/img/favicon-64-v2.png',
    tag: d.tag || undefined,
    data: { url: '/admin' },
  }))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abertas) => {
    for (const c of abertas) if (c.url.includes('/admin') && 'focus' in c) return c.focus()
    return self.clients.openWindow('/admin')
  }))
})
