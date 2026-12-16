import { useEffect, useRef } from 'react'
import type { Quality } from '../hooks/useQuality'
import { CONFIG } from '../config/site'

export function burst(kind: string, x = innerWidth / 2, y = innerHeight * 0.45) {
  window.dispatchEvent(new CustomEvent('mal-burst', { detail: { kind, x, y } }))
}
export function Scene({
  weather,
  hour,
  quality,
  opening,
}: {
  weather: string
  hour: number
  quality: Quality
  opening: boolean
}) {
  const view = useRef<HTMLDivElement>(null)
  const particles = useRef<HTMLCanvasElement>(null)
  const photo = useRef<HTMLImageElement>(null)
  const save = quality === 'save'
  const high = quality === 'high'
  const light = hour < 6 || hour >= 19 ? 'night' : hour >= 17 ? 'sunset' : 'day'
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
    if (save || opening) return
    let previous = 0
    function move(x: number, y: number) {
      const style = view.current!.style
      style.setProperty('--x', (x / innerWidth - 0.5) * -18 + 'px')
      style.setProperty('--y', (y / innerHeight - 0.5) * -15 + 'px')
      const clock = document.querySelector<HTMLElement>('.clock')
      if (clock) {
        const box = clock.getBoundingClientRect()
        clock.style.setProperty('--lx', x - box.x + 'px')
        clock.style.setProperty('--ly', y - box.y + 'px')
      }
    }
    function pointer(e: PointerEvent) {
      move(e.clientX, e.clientY)
    }
    function tilt(e: DeviceOrientationEvent) {
      if (e.gamma != null && e.beta != null)
        move(
          innerWidth * (0.5 + Math.max(-0.5, Math.min(0.5, e.gamma / 45))),
          innerHeight * (0.5 + Math.max(-0.5, Math.min(0.5, (e.beta - 40) / 60))),
        )
    }
    function tap(e: PointerEvent) {
      if (!(e.target instanceof Element) || !e.target.closest('.scenery')) return
      pointer(e)
      const node = document.createElement('div')
      node.className = 'wave'
      const lens = photo.current!.cloneNode() as HTMLImageElement
      const size = 220
      node.style.left = e.clientX - size / 2 + 'px'
      node.style.top = e.clientY - size / 2 + 'px'
      lens.src = photo.current!.currentSrc
      lens.className = ''
      lens.style.objectPosition = getComputedStyle(photo.current!).objectPosition
      lens.style.left = size / 2 - e.clientX + 'px'
      lens.style.top = size / 2 - e.clientY + 'px'
      node.appendChild(lens)
      view.current!.appendChild(node)
      node.onanimationend = () => node.remove()
      if (e.timeStamp - previous < 350 && previous > 0) {
        burst('heart', e.clientX, e.clientY)
        previous = 0
      } else previous = e.timeStamp
    }
    window.addEventListener('pointermove', pointer)
    window.addEventListener('pointerdown', tap)
    window.addEventListener('deviceorientation', tilt)
    return () => {
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('pointerdown', tap)
      window.removeEventListener('deviceorientation', tilt)
    }
  }, [save, opening])
  return (
    <>
      <div className={'scenery ' + light + ' ' + sky + (opening ? ' hazy' : '')} ref={view}>
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet={CONFIG.backgrounds.mobile} />
          <img
            ref={photo}
            className="landscape"
            src={CONFIG.backgrounds.desktop}
            alt=""
            draggable={false}
          />
        </picture>
        <div className="sunlight" />
        {!save && !opening && (sky === 'snow' || sky === 'rain' || light === 'night') && (
          <div className="atmosphere" aria-hidden>
            {Array.from({ length: high ? 50 : 19 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37.77) % 100) + '%',
                  top: ((i * 13.41) % 100) + '%',
                  animationDelay: -i * 0.62 + 's',
                  animationDuration: (sky === 'rain' ? 1 : 5) + (i % 4) + 's',
                  opacity: 0.25 + (i % 6) * 0.09,
                }}
              />
            ))}
          </div>
        )}
      </div>
      <canvas ref={particles} aria-hidden className="particles" />
    </>
  )
}
