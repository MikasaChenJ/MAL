import { useEffect, useRef } from 'react'
import type { Quality } from '../hooks/useQuality'
import { gatherPage } from '../components/liquid-glass/glass-gather'
import type { Scenery } from '../services/scenery'
import { Starlight, illuminate } from './Starlight'
import { CONFIG } from '../config/site'

export function burst(kind: string, x = innerWidth / 2, y = innerHeight * 0.45) {
  window.dispatchEvent(new CustomEvent('mal-burst', { detail: { kind, x, y } }))
}
export function Scene({
  weather,
  scene,
  quality,
  opening,
}: {
  weather: string
  scene: Scenery
  quality: Quality
  opening: boolean
}) {
  const view = useRef<HTMLDivElement>(null)
  const particles = useRef<HTMLCanvasElement>(null)
  const save = quality === 'save'
  const high = quality === 'high'
  const { light, season } = scene
  const sky = weather.includes('雪')
    ? 'snow'
    : /雨|雷/.test(weather)
      ? 'rain'
      : /云|雾/.test(weather)
        ? 'cloud'
        : 'clear'
  useEffect(() => {
    const canvas = particles.current!
    const ctx = canvas.getContext('2d')
    if (!ctx || save || opening) return
    const scale = Math.min(devicePixelRatio, high ? 2 : 1)
    const resize = () => {
      canvas.width = innerWidth * scale
      canvas.height = innerHeight * scale
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
    }
    resize()
    let frame = 0
    function fire(e: Event) {
      const { kind, x, y } = (e as CustomEvent).detail
      const start = performance.now()
      const points = Array.from({ length: high ? 130 : 64 }, (_, i) => {
        const a = Math.random() * Math.PI * 2,
          r = 40 + Math.random() * 100
        return {
          dx: kind === 'heart' ? 100 * Math.sin(a) ** 3 : r * Math.cos(a),
          dy:
            kind === 'heart'
              ? -6 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))
              : r * Math.sin(a),
          x: kind === 'fireworks' ? innerWidth * (0.2 + 0.3 * (i % 3)) : x,
          y: kind === 'fireworks' ? innerHeight * (0.35 + 0.18 * (i % 2)) : y,
          color:
            kind === 'heart'
              ? ['#ff7090', '#fff3ed', '#ffadb4'][i % 3]
              : ['#ffcb59', '#ffee9a', '#fff'][i % 3],
          size: 1 + Math.random() * 2,
        }
      })
      cancelAnimationFrame(frame)
      function draw(t: number) {
        const k = Math.min(1, (t - start) / 1800)
        const progress = 1 - (1 - k) ** 5
        ctx!.clearRect(0, 0, innerWidth, innerHeight)
        for (const p of points) {
          ctx!.fillStyle = p.color
          ctx!.globalAlpha = 1 - k ** 2
          ctx!.beginPath()
          ctx!.arc(
            p.x + p.dx * progress,
            p.y + p.dy * progress + (kind === 'heart' ? -90 : 120) * k * k,
            p.size,
            0,
            Math.PI * 2,
          )
          ctx!.fill()
        }
        if (k < 1) frame = requestAnimationFrame(draw)
      }
      frame = requestAnimationFrame(draw)
    }
    window.addEventListener('resize', resize)
    window.addEventListener('mal-burst', fire)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mal-burst', fire)
      ctx.clearRect(0, 0, innerWidth, innerHeight)
    }
  }, [quality, opening])
  useEffect(() => {
    if (opening) return
    const sky = view.current!
    let previous: PointerEvent | null = null
    let stopRipple: (() => void) | null = null
    let timer = 0
    let down: { x: number; y: number; id: number } | null = null
    function cancel() {
      clearTimeout(timer)
      down = null
    }
    function remember(e: PointerEvent) {
      cancel()
      if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element) || !sky.contains(e.target))
        return
      down = { x: e.clientX, y: e.clientY, id: e.pointerId }
      if (light === 'night') {
        timer = window.setTimeout(() => {
          previous = null
          cancel()
          illuminate({ title: CONFIG.people.map((p) => p.name).join(' ♥ '), tone: 'rose' })
        }, 650)
      }
    }
    function move(e: PointerEvent) {
      if (down && down.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12)
        cancel()
    }
    function tap(e: PointerEvent) {
      move(e)
      const valid = down?.id === e.pointerId
      cancel()
      if (save || !valid || !(e.target instanceof Element) || !sky.contains(e.target)) return
      const double =
        previous &&
        e.timeStamp - previous.timeStamp < 350 &&
        Math.hypot(previous.clientX - e.clientX, previous.clientY - e.clientY) < 42
      stopRipple = gatherPage({ x: e.clientX, y: e.clientY }, { span: double ? 230 : 160, haze: 5 })
      if (double) {
        burst('heart', e.clientX, e.clientY)
        previous = null
      } else previous = e
    }
    window.addEventListener('pointerdown', remember)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', tap)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      cancel()
      stopRipple?.()
      window.removeEventListener('pointerdown', remember)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', tap)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [save, opening, light])
  return (
    <>
      <div
        className={'scenery ' + light + ' ' + season + ' ' + sky + (opening ? ' hazy' : '')}
        ref={view}
        onContextMenu={(event) => {
          if (light === 'night') event.preventDefault()
        }}
      >
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet={CONFIG.backgrounds.mobile} />
          <img className="landscape" src={CONFIG.backgrounds.desktop} alt="" draggable={false} />
        </picture>
        <div className="sunlight" />
        {light === 'night' && <div className="stars" aria-hidden="true" />}
        {!save && !opening && (
          <Drift kind={sky === 'snow' || sky === 'rain' ? sky : season} high={high} />
        )}
      </div>
      {!opening && <Starlight still={save} />}
      <canvas ref={particles} aria-hidden className="particles" />
    </>
  )
}

export function Drift({ kind, high }: { kind: Scenery['season'] | 'rain' | 'snow'; high: boolean }) {
  const fast = kind === 'rain'
  const count = fast ? 48 : kind === 'winter' || kind === 'snow' ? 36 : 18
  const duration = fast ? 1.3 : kind === 'summer' ? 5 : 12
  return (
    <div className={'drift ' + kind} aria-hidden="true" key={kind}>
      {Array.from({ length: high ? count : Math.ceil(count * 0.65) }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37.777 + 5) % 100) + '%',
            top: kind === 'summer' ? ((i * 19.15) % 38) + 58 + '%' : undefined,
            animationDelay: -i * 2.371 + 's',
            animationDuration: duration * (1 + (i % 7) / 10) + 's',
            opacity: 0.45 + (i % 5) / 10,
            scale: 0.55 + (i % 4) / 4,
          }}
        />
      ))}
    </div>
  )
}
