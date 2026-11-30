// Velto Dueño: guarda la app en el celular para que abra rápido.
// Los datos del negocio NUNCA se guardan acá: siempre se piden a la nube.
const CACHE = 'velto-duenio-v2'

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
