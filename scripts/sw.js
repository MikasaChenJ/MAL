// scripts/static.mjs fills the manifest after Vite has hashed the assets.
const version = 'mal-static-__VERSION__'
const files = [/*__FILES__*/]
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(version).then((cache) => cache.addAll(files)))
})
// Let the next navigation take control. Switching an active audio stream from
// network to cached byte ranges can cause a media read error during a seek.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (/^mal-(static|runtime)-/.test(key) && key !== version) await caches.delete(key)
      }
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin) return
  const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname
  if (!files.includes('.' + path)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(version)
      const response = await cache.match(path)
      if (!response) return fetch(req)
      const range = req.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/)
      if (!range) return response
      const data = await response.blob()
      const start = Number(range[1]),
        end = range[2] ? Math.min(Number(range[2]), data.size - 1) : data.size - 1
      if (start > end)
        return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + data.size } })
      return new Response(data.slice(start, end + 1, data.type), {
        status: 206,
        headers: {
          'Accept-Ranges': 'bytes',
          'Content-Length': String(end - start + 1),
          'Content-Range': 'bytes ' + start + '-' + end + '/' + data.size,
          'Content-Type': data.type,
        },
      })
    })(),
  )
})
