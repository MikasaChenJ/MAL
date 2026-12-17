// Publish only generated files. Shared site content and archives already live at the root.
import { cp, readdir, unlink } from 'node:fs/promises'

const next = new Set(await readdir('dist/assets'))
await cp('dist/assets', 'assets', { recursive: true })
for (const name of ['index.html', 'sw.js', 'liquid-glass-LICENSE.txt']) {
  await cp('dist/' + name, name)
}
for (const name of await readdir('assets')) {
  if (!next.has(name) && /-[\w-]{8}\.(js|css|woff2?)$/.test(name)) await unlink('assets/' + name)
}
