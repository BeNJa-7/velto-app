// Velto Dueño: guarda la app en el celular para que abra rápido y muestra los avisos (Web Push).
// Los datos del negocio NUNCA se guardan acá: siempre se piden a la nube.
const CACHE = 'velto-duenio-v3'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  // Solo los archivos de la propia app (no la nube de datos)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  // Primero la red (así siempre llega la última versión); sin internet, lo guardado
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(req, copy))
        }
        return res
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html') || caches.match('./')))
  )
})

// Llegó un aviso (cierre de caja, anulación, resumen del día…)
self.addEventListener('push', (e) => {
  let m = {}
  try {
    m = e.data ? e.data.json() : {}
  } catch {
    m = { body: e.data ? e.data.text() : '' }
  }
  e.waitUntil(
    self.registration.showNotification(m.title || 'Velto Dueño', {
      body: m.body || '',
      tag: m.tag || undefined,
      renotify: !!m.tag,
      icon: './icon-192.png',
      badge: './icon-192.png',
      data: { tab: m.tab || 'today' }
    })
  )
})

// Se tocó el aviso: abrir la app en la pestaña que corresponde
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const tab = (e.notification.data && e.notification.data.tab) || 'today'
  const url = new URL(`./?tab=${tab}`, self.registration.scope).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.registration.scope) && 'focus' in c) {
          c.postMessage({ tab })
          return c.focus()
        }
      }
      return self.clients.openWindow(url)
    })
  )
})
