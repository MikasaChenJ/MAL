import assert from 'node:assert/strict'
import test from 'node:test'
import { inclination, pull, recoil } from '../src/services/motion.ts'
import { occasion, since } from '../src/services/time.ts'

test('重力感应以初始握持角度为零点，横屏转换坐标并限制偏移', () => {
  const base = { beta: 43, gamma: -5, angle: 0 }
  assert.deepEqual(inclination(base, base), { x: 0, y: 0 })
  assert.deepEqual(inclination(base, { beta: 110, gamma: -64, angle: 0 }), { x: -1, y: 1 })
  const side = { ...base, angle: 90 }
  assert.deepEqual(inclination(base, side), { x: 0, y: 0 })
  const offset = inclination(side, { ...side, gamma: 8 })
  assert.ok(Math.abs(offset.x) < 1e-8)
  assert.equal(offset.y, -0.5)
  const wrap = inclination({ ...base, beta: 179 }, { ...base, beta: -179 })
  assert.equal(wrap.y, 2 / 26)
})

test('拖动位移左右对称，阻力递增且不会超过边界', () => {
  assert.equal(pull(0, 15), 0)
  assert.equal(pull(-33, 15), -pull(33, 15))
  assert.ok(pull(50, 15) > pull(25, 15))
  assert.ok(pull(50, 15) < 2 * pull(25, 15))
  assert.ok(pull(4000, 15) <= 15)
})

test('五个相识天数触发专属星光，普通整百天保持原提示', () => {
  for (const days of [520, 666, 888, 1000, 1314]) {
    const on = new Date(+since + days * 86400000)
    const event = occasion(on, days)
    assert.equal(event.celebration.title, days + ' 天')
    assert.ok(event.celebration.caption)
  }
  assert.equal(occasion(new Date(2026, 10, 10), 600).celebration, undefined)
})

test('周年画面保留两人的名字，生日优先于天数彩蛋', () => {
  const anniversary = occasion(new Date(2027, 5, 7), 730).celebration
  assert.equal(anniversary.title, '相识 2 周年')
  assert.match(anniversary.caption, /Mikasa.*♥.*琳琳/)
  assert.equal(occasion(new Date(2027, 3, 11), 888).celebration, undefined)
})

test('松手时连续回弹，越过中心后在 480 毫秒内归位', () => {
  assert.equal(recoil(0), 1)
  assert.ok(recoil(65) > 0 && recoil(65) < 1)
  assert.ok(recoil(150) < 0)
  assert.equal(recoil(480), 0)
  assert.equal(recoil(1000), 0)
})
