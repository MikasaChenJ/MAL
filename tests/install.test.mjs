import test from 'node:test'
import assert from 'node:assert/strict'
import { installRoute } from '../src/services/install.ts'
const mobile = {
  enabled: true,
  standalone: false,
  hasPrompt: false,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit Safari',
  touchPoints: 5,
}
test('iPhone 和使用桌面标识的 iPad 提供主屏幕指引', () => {
  assert.equal(installRoute(mobile), 'guide')
  assert.equal(installRoute({ ...mobile, userAgent: 'Macintosh; Intel Mac OS X' }), 'guide')
  assert.equal(
    installRoute({ ...mobile, userAgent: 'Macintosh; Intel Mac OS X', touchPoints: 0 }),
    'hidden',
  )
})
test('仅收到系统安装事件时启用原生提示', () => {
  const desktop = { ...mobile, userAgent: 'Chrome Linux', touchPoints: 0 }
  assert.equal(installRoute(desktop), 'hidden')
  assert.equal(installRoute({ ...desktop, hasPrompt: true }), 'native')
})
test('独立运行及关闭安装功能时均隐藏入口', () => {
  for (const hasPrompt of [true, false]) {
    assert.equal(installRoute({ ...mobile, hasPrompt, standalone: true }), 'hidden')
    assert.equal(installRoute({ ...mobile, hasPrompt, enabled: false }), 'hidden')
  }
})
