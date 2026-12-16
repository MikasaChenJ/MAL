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
    function sample(t: number) {
      if (!begin) begin = t
      else count++
      if (t - begin < 1000 && !document.hidden) {
        frame = requestAnimationFrame(sample)
        return
      }
      if (!document.hidden) {
        slow = count < 30 ? slow + 1 : 0
        if (slow >= 3) setLevel((previous) => (previous === 'high' ? 'balanced' : 'save'))
      }
      frame = 0
    }
    function start() {
      if (!frame && level !== 'save') {
        begin = count = 0
        frame = requestAnimationFrame(sample)
      }
    }
    window.addEventListener('pointerdown', start)
    return () => {
      window.removeEventListener('pointerdown', start)
      cancelAnimationFrame(frame)
      mq.removeEventListener('change', reset)
    }
  }, [level])
  return level
}
