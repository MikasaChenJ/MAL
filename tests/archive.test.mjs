import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'

// Hashes of the standalone 2025 archive at 1e965d8.
const expected = {
  'birthday.css': '9aff68b12002ee9c4d5c9e9befdd59d7b801829ba532b5d13511ae72ac5f5f83',
  'birthday.js': 'b91f996a299160343b46f9c4d22f14d6ffd61d7b83cf2e90787acac96a40ac5c',
  'index.html': 'b975c900212f932f6151c3d86f47c7dfda9d59350de51fcf5e6a7fd1de6f991f',
  'onelastkiss.MP3': '922b0a9cea7bd0e9bdd587e1db2c46cec1163912b6a6d0ab4598879e7a505a45',
  'text.png': 'c7c6022886393efad311293ab31a5c759781b3a2303ab3aa12af7077bb083ac4',
}
test('2025 五份归档资源逐字节保持不变', () => {
  const folder = new URL('../archives/2025/', import.meta.url)
  assert.deepEqual(readdirSync(folder).sort(), Object.keys(expected).sort())
  for (const [file, hash] of Object.entries(expected)) {
    assert.equal(
      createHash('sha256')
        .update(readFileSync(new URL(file, folder)))
        .digest('hex'),
      hash,
      file,
    )
  }
})
