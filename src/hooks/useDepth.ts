import { useEffect, useState } from 'react'
import { followGlass } from '../components/liquid-glass'
import { clampAxis, inclination, pull, recoil, type Attitude } from '../services/motion'
import { toast } from '../components/liquid-glass/glass-toast'

type Sensor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<string>
}

export function useTilt() {
  const [enabled, enable] = useState(false)
  const [pending, wait] = useState(false)
  const [media] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduced, reduce] = useState(media.matches)
  useEffect(() => {
    const update = () => {
      reduce(media.matches)
      if (media.matches) enable(false)
    }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [media])
  const sensor = window.DeviceOrientationEvent as Sensor | undefined
  const supported =
    !reduced &&
    !!sensor &&
    window.isSecureContext &&
    (navigator.maxTouchPoints > 0 || !!sensor.requestPermission)
  async function toggle() {
    if (enabled) return enable(false)
    if (!supported || pending) return
    wait(true)
    try {
      if (sensor?.requestPermission && (await sensor.requestPermission()) !== 'granted') {
        toast.info('未获得感应权限，仍可用手指移动光影')
        return
      }
      enable(true)
    } catch {
      toast.info('无法使用重力感应，仍可用手指移动光影')
    } finally {
      wait(false)
    }
  }
  return { enabled, reduced, supported, pending, toggle, enable }
}
export type Tilt = ReturnType<typeof useTilt>

// Only the glass surface subscribes to changes in lens strength. The clock and its
// controls keep their React state while the image layers move directly in CSS.
export function useDepth(save: boolean, tilt: Tilt) {
  const [strength, setStrength] = useState(0)
  const { enabled, enable, reduced } = tilt
  useEffect(() => {
    const card = document.querySelector<HTMLElement>('.hero .clock')
    const scene = document.querySelector<HTMLElement>('.scenery')
    setStrength(0)
    if (reduced || !card || !scene) return
    let anchor: Attitude | undefined
    let released = -Infinity
    let timer = 0,
      frame = 0,
      last = 0,
      level = 0
    let drag: { x: number; y: number; id: number } | undefined
    let x = 0,
      y = 0,
      dx = 0,
      dy = 0,
      px = 0,
      py = 0
    function paint(t: number) {
      frame = 0
      if (!card || !scene || document.hidden) return
      const step = 1 - Math.exp(-Math.min(64, t - last) / 85)
      last = t
      px += (x - px) * step
      py += (y - py) * step
      const bounce = drag ? 1 : recoil(t - released)
      const shiftX = pull(dx, Math.min(30, innerWidth * 0.034)) * bounce
      const shiftY = pull(dy, Math.min(24, innerHeight * 0.032)) * bounce
      scene.style.setProperty('--x', -px * Math.min(10, innerWidth * 0.014) + 'px')
      scene.style.setProperty('--y', -py * Math.min(9, innerHeight * 0.014) + 'px')
      scene.style.setProperty('--near-x', px * 14 + shiftX * 0.35 + 'px')
      scene.style.setProperty('--near-y', py * 11 + shiftY * 0.35 + 'px')
      // A moving highlight must not retarget the spring while the card settles.
      card.style.setProperty('--parallax-x', px * 3 + 'px')
      card.style.setProperty('--parallax-y', py * 3 + 'px')
      card.style.setProperty('--tx', shiftX + 'px')
      card.style.setProperty('--ty', shiftY + 'px')
      card.style.setProperty('--lx', 50 + clampAxis(px + shiftX / 45) * 50 + '%')
      card.style.setProperty('--ly', 50 + clampAxis(py + shiftY / 34) * 50 + '%')
      const next = Math.round(
        Math.min(1, Math.hypot(px, py) * 0.64 + Math.hypot(shiftX, shiftY) / 25) * 8,
      )
      if (!save && next !== level) {
        level = next
        setStrength(next)
      }
      if (!save) followGlass(card)
      if ((!drag && t - released < 480) || Math.abs(x - px) + Math.abs(y - py) > 0.004)
        frame = requestAnimationFrame(paint)
    }
    function schedule() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(paint)
    }
    function begin(e: PointerEvent) {
      if (!e.isPrimary) {
        release()
        return
      }
      if (e.target instanceof Element && scene?.contains(e.target)) pointer(e)
      if (
        e.button !== 0 ||
        !(e.target instanceof Element) ||
        !card?.contains(e.target) ||
        e.target.closest('button,a,input,textarea,[role="slider"],.mode-tabs') ||
        (e.pointerType === 'touch' && (e.clientX < 24 || e.clientX > innerWidth - 24))
      )
        return
      dx = dy = 0
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
      card.setPointerCapture(e.pointerId)
    }
    function pointer(e: PointerEvent) {
      if (!e.isPrimary) return
      if (drag && drag.id === e.pointerId) {
        dx = e.clientX - drag.x
        dy = e.clientY - drag.y
        if (Math.hypot(dx, dy) > 4) card?.setAttribute('data-dragging', '')
      }
      if (!enabled || e.pointerType === 'mouse' || drag) {
        x = clampAxis((e.clientX / innerWidth) * 2 - 1)
        y = clampAxis((e.clientY / innerHeight) * 2 - 1)
        schedule()
      }
    }
    function release(e?: PointerEvent) {
      if (!drag || (e && e.pointerId !== drag.id)) return
      drag = undefined
      card?.removeAttribute('data-dragging')
      released = dx || dy ? performance.now() : -Infinity
      if (e?.pointerType !== 'mouse') x = y = 0
      schedule()
    }
    function orient(e: DeviceOrientationEvent) {
      if (
        document.hidden ||
        drag ||
        e.beta == null ||
        e.gamma == null ||
        !Number.isFinite(e.gamma) ||
        !Number.isFinite(e.beta)
      )
        return
      const sample = {
        beta: e.beta,
        gamma: e.gamma,
        angle: screen.orientation?.angle ?? window.orientation ?? 0,
      }
      clearTimeout(timer)
      if (!anchor || anchor.angle !== sample.angle) anchor = sample
      const target = inclination(anchor, sample)
      if (Math.abs(target.x - x) + Math.abs(target.y - y) < 0.025) return
      x = target.x
      y = target.y
      schedule()
    }
    function reset() {
      release()
      anchor = undefined
      x = y = 0
      clearTimeout(timer)
      if (!document.hidden && enabled)
        timer = window.setTimeout(() => {
          enable(false)
          toast.info('没有收到感应数据，已恢复触控光影')
        }, 5000)
      schedule()
    }
    reset()
    if (enabled) window.addEventListener('deviceorientation', orient)
    window.addEventListener('pointerdown', begin)
    window.addEventListener('pointermove', pointer)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    card.addEventListener('lostpointercapture', release)
    window.addEventListener('blur', reset)
    document.addEventListener('visibilitychange', reset)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      card.removeAttribute('data-dragging')
      for (const name of ['--tx', '--ty', '--lx', '--ly', '--parallax-x', '--parallax-y'])
        card.style.removeProperty(name)
      for (const name of ['--x', '--y', '--near-x', '--near-y']) scene.style.removeProperty(name)
      window.removeEventListener('deviceorientation', orient)
      window.removeEventListener('pointerdown', begin)
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      card.removeEventListener('lostpointercapture', release)
      window.removeEventListener('blur', reset)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [enabled, save, enable, reduced])
  return strength
}
