import { cp, readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
for (const name of ['archives', 'image', 'music', 'CNAME', 'manifest.json'])
  await cp(name, 'dist/' + name, { recursive: true })
await cp('src/components/liquid-glass/LICENSE', 'dist/liquid-glass-LICENSE.txt')
const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile())
  .map((e) => e.parentPath.replaceAll('\\', '/').replace(/^dist/, '') + '/' + e.name)
  .sort()
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(await readFile('dist' + file))
const sw = await readFile('scripts/sw.js', 'utf8')
const version = hash.update(sw).digest('hex').slice(0, 16)
const paths = files
  .filter((p) => !p.endsWith('.woff') && !p.match(/\/(CNAME|liquid-glass-LICENSE.txt)$/))
  .map((p) => '.' + p)
await writeFile(
  'dist/sw.js',
  sw.replace('__VERSION__', version).replace('/*__FILES__*/', JSON.stringify(paths).slice(1, -1)),
)
console.log('MAL offline cache', version, paths.length, 'files')
