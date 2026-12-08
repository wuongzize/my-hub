/* 推送通知：由 vite-plugin-pwa 生成的 service worker 通过 importScripts 载入（见 vite.config.ts）。
 * 消息由 GitHub Action 经 Firebase Cloud Messaging 发出（data 消息：title / body / url / tag）。 */
self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { data: { body: event.data ? event.data.text() : '' } }
  }
  const d = payload.data || {}
  const n = payload.notification || {}
  const title = d.title || n.title || 'my-hub'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: d.body || n.body || '',
      tag: d.tag || 'my-hub',
      icon: 'pwa-192.png',
      badge: 'pwa-192.png',
      data: { url: d.url || './' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL((event.notification.data && event.notification.data.url) || './', self.registration.scope).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          if ('navigate' in c) c.navigate(url).catch(() => {})
          return c.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})
