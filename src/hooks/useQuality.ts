import { useEffect, useState } from 'react'
export type Quality = 'high' | 'balanced' | 'save'
function initial(): Quality {
  if (
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !document.createElement('canvas').getContext('webgl2')
  )
    return 'save'
  return navigator.hardwareConcurrency <= 4 || matchMedia('(pointer:coarse)').matches
    ? 'balanced'
    : 'high'
}
export function useQuality() {
  const [level, setLevel] = useState(initial)
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const reset = () => setLevel(initial())
    mq.addEventListener('change', reset)
    // Sample only during interaction, never run an idle performance loop.
    let frame = 0,
      begin = 0,
      count = 0,
      slow = 0
    // Changing quality replaces the glass hosts. Wait for pointers and the
    // spring to settle so a captured gesture never loses its target.
    let idle = 0
    const pressed = new Set<number>()
    function settle() {
      clearTimeout(idle)
      if (slow >= 3 && !pressed.size)
        idle = window.setTimeout(() => {
          setLevel((previous) => (previous === 'high' ? 'balanced' : 'save'))
        }, 650)
    }
    function finish(e: PointerEvent) {
      pressed.delete(e.pointerId)
      settle()
    }
    function clear() {
      pressed.clear()
      settle()
    }
    function sample(t: number) {
      if (!begin) begin = t
      else count++
      if (t - begin < 1000 && !document.hidden) {
        frame = requestAnimationFrame(sample)
        return
      }
      if (!document.hidden) {
        slow = count < 30 ? slow + 1 : 0
        settle()
      }
      frame = 0
    }
    function start(e: PointerEvent) {
      pressed.add(e.pointerId)
      clearTimeout(idle)
      if (!frame && level !== 'save') {
        begin = count = 0
        frame = requestAnimationFrame(sample)
      }
    }
    window.addEventListener('pointerdown', start)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
      window.removeEventListener('blur', clear)
      clearTimeout(idle)
      cancelAnimationFrame(frame)
      mq.removeEventListener('change', reset)
    }
  }, [level])
  return level
}
