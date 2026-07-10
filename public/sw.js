const CACHE_NAME = 'cuanflix-v1'
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/logo-default.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch(() => {
        // Abaikan error jika beberapa asset tidak ditemukan
      })
    })
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  // Hanya cache GET requests
  if (event.request.method !== 'GET') return

  // Hanya tangani request yang menuju ke origin kita sendiri (bypass Google OAuth dll)
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Clone response untuk disimpan di cache jika berhasil
        if (response && response.status === 200) {
          const responseClone = response.clone()
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone)
          })
        }
        return response
      })
      .catch(() => {
        // Fallback ke cache jika offline
        return caches.match(event.request)
      })
  )
})

// Handle push notifications
self.addEventListener('push', (event) => {
  if (!event.data) return

  let data = {}
  try {
    data = event.data.json()
  } catch (e) {
    data = { title: 'CuanFlix', body: event.data.text() }
  }

  const options = {
    body: data.body || 'Ada informasi baru untuk Anda!',
    icon: '/logo-default.png',
    badge: '/logo-default.png',
    vibrate: [200, 100, 200],
    tag: data.tag || 'cuanflix-notif',
    image: data.image || data.imageUrl || undefined,
    data: { url: data.url || '/dashboard' },
    actions: [
      { action: 'open', title: 'Buka Sekarang' },
      { action: 'close', title: 'Tutup' }
    ]
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'CuanFlix', options)
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  if (event.action === 'close') return

  const targetUrl = event.notification.data?.url || '/dashboard'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl)
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
    })
  )
})
