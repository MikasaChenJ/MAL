import assert from 'node:assert/strict'
import test from 'node:test'
import { defaults, readScenery, resolveScenery } from '../src/services/scenery.ts'
import { swipe } from '../src/services/gesture.ts'

test('自动晨昏按本地 5、8、17、19 点切换', () => {
  for (const [hour, light] of [
    [0, 'night'],
    [4, 'night'],
    [5, 'dawn'],
    [7, 'dawn'],
    [8, 'day'],
    [16, 'day'],
    [17, 'sunset'],
    [18, 'sunset'],
    [19, 'night'],
    [23, 'night'],
  ]) {
    assert.equal(resolveScenery(new Date(2026, 0, 2, hour), defaults).light, light)
  }
})
test('四季按月份切换，跨年保持冬季', () => {
  const sequence = Array.from(
    { length: 13 },
    (_, i) => resolveScenery(new Date(2026, i, 1), defaults).season,
  )
  assert.deepEqual(
    sequence,
    'winter winter spring spring spring summer summer summer autumn autumn autumn winter winter'.split(
      ' ',
    ),
  )
})
test('时段和季节可单独覆盖自动设置', () => {
  const now = new Date(2026, 11, 17, 13)
  assert.deepEqual(resolveScenery(now, { ...defaults, light: 'night' }), {
    light: 'night',
    season: 'winter',
  })
  assert.deepEqual(resolveScenery(now, { ...defaults, season: 'summer' }), {
    light: 'day',
    season: 'summer',
  })
})
test('损坏、未知或不可访问的风景设置回到自动模式', () => {
  assert.deepEqual(
    readScenery({
      getItem() {
        throw new Error('unavailable')
      },
    }),
    defaults,
  )
  for (const raw of [
    '{',
    'null',
    '{"light":"night","season":"toString"}',
    '{"light":"test","season":"winter"}',
  ]) {
    assert.deepEqual(readScenery({ getItem: () => raw }), defaults)
  }
  const custom = { light: 'night', season: 'summer' }
  assert.deepEqual(readScenery({ getItem: () => JSON.stringify(custom) }), custom)
})
test('横滑和下拉分开识别，短触、斜滑、上滑均忽略', () => {
  const move = (x, y) => swipe({ clientX: 105, clientY: 180 }, { clientX: 105 + x, clientY: 180 + y })
  assert.equal(move(-80, 10), 'left')
  assert.equal(move(72, -16), 'right')
  assert.equal(move(12, 100), 'down')
  for (const [x, y] of [
    [10, 3],
    [0, 60],
    [91, 90],
    [10, -100],
  ])
    assert.equal(move(x, y), null)
})
