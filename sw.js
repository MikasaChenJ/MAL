// scripts/static.mjs fills the manifest after Vite has hashed the assets.
const version = 'mal-static-724f15097df9ef2d'
const files = ["./archives/2025/birthday.css","./archives/2025/birthday.js","./archives/2025/index.html","./archives/2025/onelastkiss.MP3","./archives/2025/text.png","./assets/cormorant-garamond-latin-500-italic-Y14P-dkT.woff2","./assets/cormorant-garamond-latin-500-normal-BsRWmXhO.woff2","./assets/glass-D3y9DRvT.js","./assets/index-Bbl59Ok-.js","./assets/index-ZXc4CFSZ.css","./assets/lunar-BMEgDwEB.js","./assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","./assets/manrope-greek-wght-normal-DYTlBpHj.woff2","./assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","./assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","./assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2","./assets/react-iatO0Ots.js","./assets/vendor-CRDs0hyQ.js","./assets/vendor-DhxISxaX.css","./image/apple-touch-icon.png","./image/favicon.png","./image/icon-192.png","./image/icon-512.png","./image/icon-maskable-512.png","./image/logo-legacy.png","./image/logo.png","./image/m.jpg","./image/mal-app-icon.svg","./image/mal-mark.svg","./image/mal-maskable.svg","./image/pc.jpg","./image/pwa-v2/apple-touch-icon.png","./image/pwa-v2/favicon.png","./image/pwa-v2/icon-192.png","./image/pwa-v2/icon-512.png","./image/pwa-v2/icon-maskable-512.png","./index.html","./manifest.json","./music/onelastkiss.m4a"]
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
