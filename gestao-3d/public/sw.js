// Service worker do Gestão 3D: só cuida das notificações de pedido (não guarda páginas em cache).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { titulo: 'Gestão 3D', corpo: e.data ? e.data.text() : '' } }
  const base = self.registration.scope
  e.waitUntil(
    self.registration.showNotification(d.titulo || 'Novo pedido', {
      body: d.corpo || '',
      icon: base + 'icons/icon-192.png',
      badge: base + 'icons/favicon-64.png',
      tag: d.tag || undefined,
      renotify: true,
      requireInteraction: true,
      vibrate: [200, 100, 200],
      data: { url: base + (d.url || '#vendas') },
    }),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abertas) => {
      for (const c of abertas) {
        if (c.url.startsWith(self.registration.scope) && 'focus' in c) {
          c.navigate(url).catch(() => {})
          return c.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})
