import { Resvg } from '@resvg/resvg-js'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Build every size from the same single-stroke mark used in the header.
// The system adds its own mask to iOS and Android home screen icons.
const master = await readFile('image/mal-mark.svg', 'utf8')
const ribbon = master.match(/\sd="([^"]+)"/)?.[1]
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
   <path id="mark" d="${ribbon}" />
   <linearGradient id="sky" x1=".14" y1="0" x2=".8" y2="1">
    <stop stop-color="#305e8b"/><stop offset=".48" stop-color="#13305a"/><stop offset="1" stop-color="#071b39"/>
   </linearGradient>
   <radialGradient id="light" cx=".82" cy="1.09" r=".86">
    <stop stop-color="#448ab3" stop-opacity=".84"/><stop offset="1" stop-color="#105881" stop-opacity="0"/>
   </radialGradient>
   <linearGradient id="rim" x2=".25" y2="1">
     <stop stop-color="white"/><stop offset=".35" stop-color="#adcced"/><stop offset=".65" stop-color="#6180a5"/><stop offset="1" stop-color="#beddf3"/>
   </linearGradient>
   <linearGradient id="glass" x1=".12" y1="0" x2=".54" y2="1">
     <stop stop-color="white"/><stop offset=".44" stop-color="#e2f3ff"/>
     <stop offset=".6" stop-color="#b6d6ef"/><stop offset=".81" stop-color="#f6fbff"/><stop offset="1" stop-color="#c9e6f8"/>
   </linearGradient>
   <filter id="lift" x="-40%" y="-60%" width="180%" height="220%">
     <feGaussianBlur stdDeviation="12"/>
   </filter>
  </defs>
  <g clip-path="url(#edge)">
   <rect width="512" height="512" fill="url(#sky)"/>
   <rect width="512" height="512" fill="url(#light)"/>
   <g transform="translate(256 256) scale(${scale}) translate(-268 -256)"
      fill="none" stroke-linecap="round" stroke-linejoin="round">
    <use href="#mark" transform="translate(0 17)" stroke="#001126" stroke-width="56" opacity=".63" filter="url(#lift)"/>
    <use href="#mark" transform="translate(0 6)" stroke="#527aa3" stroke-width="54"/>
    <use href="#mark" stroke="url(#rim)" stroke-width="54"/>
    <use href="#mark" transform="translate(0 -2)" stroke="url(#glass)" stroke-width="45"/>
    <use href="#mark" transform="translate(0 -3)" stroke="#fff" stroke-opacity=".32" stroke-width="38"/>
   </g>
  </g>
 </svg>`
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()
  await writeFile(join(folder, name + '.png'), png)
}
