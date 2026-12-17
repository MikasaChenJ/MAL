import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CONFIG } from '../src/config/site.ts'

test('One Last Kiss 的文件头含整曲时长，播放器无需等分段下载', () => {
  const track = CONFIG.music.playlist.find((item) => item.title === 'One Last Kiss')
  assert.match(track.src, /\.m4a$/)
  const file = readFileSync(new URL('../' + track.src, import.meta.url))
  const header = file.subarray(0, file.indexOf('mdat'))
  assert.equal(header.toString('ascii', 4, 8), 'ftyp')
  assert.ok(header.includes('moov') && !header.includes('moof'))
  // ISO BMFF movie header. Version 1 uses 64-bit timestamps and duration.
  const mvhd = header.indexOf('mvhd')
  assert.ok(mvhd > 0)
  const v1 = header[mvhd + 4] === 1
  const scale = mvhd + (v1 ? 24 : 16)
  const units = v1 ? Number(header.readBigUInt64BE(scale + 4)) : header.readUInt32BE(scale + 4)
  assert.equal(Math.floor(units / header.readUInt32BE(scale)), 4 * 60 + 7)
})
