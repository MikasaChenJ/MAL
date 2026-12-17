import { useEffect, useRef, useState } from 'react'
import type { Celebration } from '../services/time'

export function illuminate(detail: Celebration) {
  window.dispatchEvent(new CustomEvent('mal-sky', { detail }))
}

const hues = {
  rose: ['#ffe4ed', '#ff9ebd', '#fff8e2'],
  gold: ['#ffe8a4', '#ffbb79', '#fffceb'],
  ice: ['#beedff', '#81c4ff', '#fffef6'],
  lilac: ['#ede1ff', '#c8acff', '#ffc9e1'],
}
const clamp = (n: number) => Math.max(0, Math.min(n, 1))
const smooth = (n: number) => {
  const v = clamp(n)
  return v * v * (3 - 2 * v)
}

// Rasterize the site's real type once. Sample only the letter strokes so there
// is no per-frame pixel readback, even on a high-density phone screen.
function lettering(title: string, width: number, height: number) {
  const mask = document.createElement('canvas')
  const pen = mask.getContext('2d', { willReadFrequently: true })!
  const typeface = /[0-9]/.test(title)
    ? '"Manrope Variable", "Songti SC", serif'
    : '"Cormorant Garamond", "Songti SC", serif'
  const font = (size: number) => '500 ' + size + 'px ' + typeface
  pen.font = font(100)
  const size = Math.min(136, height * 0.2, (100 * width * 0.82) / pen.measureText(title).width)
  mask.width = Math.ceil((size * pen.measureText(title).width) / 100) + 8
  mask.height = Math.ceil(size * 1.55)
  pen.font = font(size)
  pen.textBaseline = 'middle'
  pen.textAlign = 'center'
  pen.fillStyle = '#fff'
  pen.fillText(title, mask.width / 2, mask.height / 2)
  const pixels = pen.getImageData(0, 0, mask.width, mask.height).data
  const dots = []
  const gap = Math.max(1.6, size / 24)
  for (let y = 0; y < mask.height; y += gap) {
    for (let x = 0; x < mask.width; x += gap) {
      if (pixels[(Math.floor(y) * mask.width + Math.floor(x)) * 4 + 3] > 55)
        dots.push({ x: x - mask.width / 2, y: y - mask.height / 2 })
    }
  }
  return { mask, dots, size }
}

function lightShow(canvas: HTMLCanvasElement, message: Celebration, still: boolean, done: () => void) {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    done()
    return
  }
  const w = innerWidth,
    h = innerHeight,
    scale = Math.min(devicePixelRatio, 2)
  canvas.width = w * scale
  canvas.height = h * scale
  ctx.scale(scale, scale)
  const cx = w / 2,
    cy = h * (message.caption ? 0.46 : 0.5)
  const { mask, dots, size } = lettering(message.title, w, h)
  const colors = hues[message.tone]
  const particles = dots.map(({ x, y }, i) => {
    const angle = Math.random() * Math.PI * 2,
      r = 0.5 + Math.random() * 0.4
    return {
      x: x + cx,
      y: y + cy,
      sx: cx + w * r * Math.cos(angle),
      sy: cy + h * r * Math.sin(angle),
      delay: Math.random() * 0.42,
      spin: (i % 2 ? 1 : -1) * Math.random() * h * 0.21,
      speed: 0.7 + Math.random() * 0.65,
      radius: 0.55 + Math.random() * Math.min(1.1, size / 55),
      color: colors[i % 3],
    }
  })
  const stars = Array.from({ length: Math.min(240, Math.floor((w * h) / 2800)) }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.4 + Math.random() * 1.2,
  }))
  const length = w + h * 2
  const start = performance.now()
  let id = 0,
    timeout = 0
  function draw(t: number) {
    if (!ctx) return
    const s = still ? 2.2 : (t - start) / 1000
    if (s >= 5.1) {
      done()
      return
    }
    ctx.clearRect(0, 0, w, h)
    for (const [i, star] of stars.entries()) {
      ctx.globalAlpha = 0.42 + 0.34 * Math.sin(s * 2.6 + i)
      ctx.fillStyle = colors[i % 3]
      ctx.fillRect(star.x, star.y, star.r, star.r)
      if (i % 12 === 0) {
        ctx.fillRect(star.x - 3, star.y, 8, 0.7)
        ctx.fillRect(star.x, star.y - 5, 0.7, 11)
      }
    }
    for (const p of particles) {
      const u = smooth((s - p.delay) / 1.45),
        v = clamp((s - 3.16 - p.delay) / 1.25)
      if (s < p.delay) continue
      const sweep = length * v * v * p.speed
      const x = p.sx + (p.x - p.sx) * u - sweep
      const y = p.sy + (p.y - p.sy) * u + Math.sin(u * Math.PI) * p.spin + sweep * 0.46
      if (x < 0 || x > w || y < 0 || y > h) continue
      ctx.globalAlpha = clamp((s - p.delay) * 3) * (0.68 + 0.28 * Math.sin(5 * s + p.spin)) * (1 - v)
      ctx.fillStyle = p.color
      if (v > 0 && p.speed > 1.12) {
        ctx.strokeStyle = p.color
        ctx.globalAlpha *= 0.42
        const tail = v * 85
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + tail, y - tail * 0.46)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(x, y, p.radius, 0, 2 * Math.PI)
      ctx.fill()
    }
    const glow = smooth((s - 1.18) / 0.62) * (1 - smooth((s - 3.02) / 0.48))
    if (glow > 0) {
      ctx.globalAlpha = glow * 0.88
      ctx.shadowColor = colors[1]
      ctx.shadowBlur = scale * 13
      ctx.drawImage(mask, cx - mask.width / 2, cy - mask.height / 2)
      ctx.shadowBlur = 0
      if (message.caption) {
        ctx.fillStyle = colors[0]
        ctx.textAlign = 'center'
        ctx.font = '500 ' + Math.min(25, w * 0.047) + 'px "Cormorant Garamond", serif'
        ctx.fillText(message.caption, cx, cy + size * 0.92 + 18, w * 0.84)
      }
    }
    if (!still) id = requestAnimationFrame(draw)
  }
  if (still) {
    draw(start)
    timeout = window.setTimeout(done, 3000)
  } else id = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(id)
    clearTimeout(timeout)
  }
}

export function Starlight({ still }: { still: boolean }) {
  const [message, set] = useState<Celebration | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    function show(e: Event) {
      set((e as CustomEvent<Celebration>).detail)
    }
    window.addEventListener('mal-sky', show)
    return () => window.removeEventListener('mal-sky', show)
  }, [])
  useEffect(() => {
    if (!message || !canvas.current) return
    const close = () => set(null)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    const stop = lightShow(canvas.current, message, still, close)
    window.addEventListener('keydown', key)
    window.addEventListener('resize', close)
    document.addEventListener('visibilitychange', close)
    return () => {
      stop?.()
      window.removeEventListener('keydown', key)
      window.removeEventListener('resize', close)
      document.removeEventListener('visibilitychange', close)
    }
  }, [message, still])
  if (!message) return null
  return (
    <div
      className="star-reveal"
      data-tone={message.tone}
      data-still={still || undefined}
      onPointerDown={() => set(null)}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <span className="sr-only" role="status">
        {message.title} {message.caption}
      </span>
      <button type="button" onClick={() => set(null)} aria-label="关闭星光">
        轻点收起
      </button>
    </div>
  )
}
