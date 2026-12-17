import { useEffectEvent, useEffect, useRef, type TouchEvent } from 'react'
import { swipe, type Point } from '../services/gesture'

const exclude = 'button,a,input,textarea,[role="slider"],[role="radiogroup"]'

// Do not intercept the browser's edge gestures, pinch zoom or a component's own drag.
export function useClockSwipe(move: (step: number) => void) {
  const shift = useEffectEvent(move)
  useEffect(() => {
    let start: Point | undefined
    function begin(e: globalThis.TouchEvent) {
      start = undefined
      if (
        e.touches.length !== 1 ||
        !(e.target instanceof Element) ||
        !e.target.closest('.clock,.scenery') ||
        e.target.closest(exclude)
      )
        return
      const touch = e.touches[0]
      if (touch.clientX > 24 && touch.clientX < innerWidth - 24)
        start = { clientX: touch.clientX, clientY: touch.clientY }
    }
    function end(e: globalThis.TouchEvent) {
      if (!start) return
      const dir = swipe(start, e.changedTouches[0])
      start = undefined
      if (dir === 'left' || dir === 'right') shift(dir === 'left' ? 1 : -1)
    }
    function cancel() {
      start = undefined
    }
    window.addEventListener('touchstart', begin, { passive: true })
    window.addEventListener('mal-sky', cancel)
    window.addEventListener('touchend', end)
    window.addEventListener('touchcancel', cancel)
    return () => {
      window.removeEventListener('touchstart', begin)
      window.removeEventListener('mal-sky', cancel)
      window.removeEventListener('touchend', end)
      window.removeEventListener('touchcancel', cancel)
    }
  }, [])
}

export function usePullDown(close: () => void) {
  const start = useRef<Point | null>(null)
  function cancel() {
    start.current = null
  }
  return {
    onTouchStart(e: TouchEvent<HTMLElement>) {
      cancel()
      if (e.touches.length !== 1 || !(e.target instanceof Element) || e.target.closest(exclude)) return
      // A swipe scrolling an inner list to its top must not also close the sheet.
      for (let el: Element | null = e.target; el; el = el.parentElement) {
        if (el.scrollTop > 0) return
        if (el === e.currentTarget) break
      }
      const { clientX, clientY } = e.touches[0]
      start.current = { clientX, clientY }
    },
    onTouchCancel: cancel,
    onTouchEnd(e: TouchEvent<HTMLElement>) {
      if (start.current && swipe(start.current, e.changedTouches[0]) === 'down') close()
      cancel()
    },
  }
}
