import { Resvg } from '@resvg/resvg-js'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Reuse the original MAL ribbon, including its proportions and round caps.
// The system adds its own mask to iOS and Android home screen icons.
const master = await readFile('image/mal-mark.svg', 'utf8')
const ribbon = master.match(/<path\s[^>]+\/>/)?.[0]
if (!ribbon) throw Error('Missing MAL ribbon path')
const folder = 'image/pwa-v2'
await mkdir(folder, { recursive: true })
for (const [name, size, scale, radius] of [
  ['favicon', 64, 1.01, 112],
  ['apple-touch-icon', 180, 0.93, 0],
  ['icon-192', 192, 0.93, 94],
  ['icon-512', 512, 0.93, 94],
  ['icon-maskable-512', 512, 0.79, 0],
]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
   <clipPath id="edge"><rect width="512" height="512" rx="${radius}"/></clipPath>
   <linearGradient id="sky" x2=".25" y2="1">
    <stop stop-color="#174877"/><stop offset=".57" stop-color="#4993b9"/><stop offset="1" stop-color="#98dfde"/>
   </linearGradient>
   <radialGradient id="light" cx=".25" cy=".12" r=".82">
    <stop stop-color="#feffff" stop-opacity=".36"/><stop offset="1" stop-color="#ecfeff" stop-opacity="0"/>
   </radialGradient>
   <linearGradient id="ribbon" x1="0" y1="0" x2=".15" y2="1">
    <stop stop-color="#fff"/><stop offset=".60" stop-color="#f6feff"/><stop offset="1" stop-color="#bdeaff"/>
   </linearGradient>
   <linearGradient id="tide" x2="1" y2=".7">
    <stop stop-color="#5db7d9"/><stop offset=".62" stop-color="#14648f"/><stop offset="1" stop-color="#1e436a"/>
   </linearGradient>
  </defs>
  <g clip-path="url(#edge)">
   <rect width="512" height="512" fill="url(#sky)"/>
   <rect width="512" height="512" fill="url(#light)"/>
   <path d="M-10 360 Q130 258 295 340 T550 302 V520 H-10Z" fill="#c0f7ff" fill-opacity=".32"/>
   <path d="M-10 406 C178 534 327 245 526 278 V520 H-10Z" fill="url(#tide)" stroke="#beecff" stroke-opacity=".52" stroke-width="3"/>
   <path d="M-10 441 C188 595 380 289 534 376 V525 H-10Z" fill="#142d56" fill-opacity=".42"/>
   <g transform="translate(256 256) scale(${scale}) translate(-268 -260)">
    <g transform="translate(0 10)" opacity=".32">${ribbon.replace('#111318', '#10385f')}</g>
    ${ribbon.replace('#111318', 'url(#ribbon)')}
   </g>
   <rect x="4" y="4" width="504" height="504" rx="${Math.max(0, radius - 4)}" fill="none" stroke="#fff" stroke-width="7" opacity=".24"/>
  </g>
 </svg>`
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()
  await writeFile(join(folder, name + '.png'), png)
}
