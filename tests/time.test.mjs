import test from 'node:test'
import assert from 'node:assert/strict'
import { CONFIG } from '../src/config/site.ts'
import { dayKey, birthdays, nextBirthday, splitTime, occasion } from '../src/services/time.ts'
const [m, l] = CONFIG.people
test('2025 六月十九、闰六月十九分别计算', () => {
  assert.deepEqual(
    birthdays(l, 2025).map((t) => dayKey(t.date)),
    ['2025-07-13', '2025-08-12'],
  )
  assert.equal(nextBirthday(l, new Date(2025, 6, 13, 23)).today, true)
  assert.equal(nextBirthday(l, new Date(2025, 6, 14)).passedFirst, true)
  assert.equal(nextBirthday(l, new Date(2025, 7, 12, 23)).today, true)
  assert.equal(nextBirthday(l, new Date(2025, 7, 13)).date.getFullYear(), 2026)
})
test('阳历生日当日及次日跨年', () => {
  assert.equal(nextBirthday(m, new Date(2026, 3, 11, 23, 59)).today, true)
  assert.equal(dayKey(nextBirthday(m, new Date(2026, 3, 12)).date), '2027-04-11')
})
test('倒计时不会变负，天数进位', () => {
  assert.deepEqual(splitTime(-1), [0, 0, 0, 0])
  assert.deepEqual(splitTime(86399999), [0, 23, 59, 59])
  assert.deepEqual(splitTime(86400000), [1, 0, 0, 0])
})
test('纪念日优先级', () => {
  assert.equal(occasion(new Date(2026, 5, 7), 365).kind, 'fireworks')
  assert.equal(occasion(new Date(2026, 10, 9), 520).kind, 'heart')
  assert.equal(occasion(new Date(2027, 0, 1), 573).kind, 'fireworks')
})
test('阳历与阴历倒计时、临近生日提示', () => {
  assert.equal(occasion(new Date(2026, 3, 4, 11), 301).kind, 'reminder')
  assert.equal(nextBirthday(l, new Date(2026, 11, 17)).double, false)
  assert.equal(dayKey(nextBirthday(l, new Date(2026, 11, 17)).date), '2027-07-22')
})
