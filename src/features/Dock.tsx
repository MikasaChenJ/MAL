import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { GlassCard, GlassLayer, followGlass } from '../components/liquid-glass'

const optics = {
  borderColor: '#ffffff',
  borderAlpha: 0.58,
  borderWidth: 1.1,
  refraction: 1.23,
  dispersion: 0.09,
  light: 0.2,
  cursorLight: true,
}
const lens = { ...optics, magnify: 0.1, refraction: 1.32, borderAlpha: 0.72 }
const holdTime = 460

function item(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLButtonElement>('button.dock-item') : null
}

export function Dock({ children, save, night }: { children: ReactNode; save: boolean; night: boolean }) {
  const nav = useRef<HTMLElement>(null)
  const [slot, point] = useState(0)
  const [visible, show] = useState(false)
  const [hint, label] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const press = useRef<{ x: number; y: number; id: number } | null>(null)
  const held = useRef(false)

  function hide() {
    clearTimeout(timer.current)
    press.current = null
    label('')
    show(false)
  }

  function mark(button: HTMLButtonElement, delay: number) {
    const root = nav.current!
    const index = Array.from(root.querySelectorAll('.dock-item')).indexOf(button)
    if (index < 0) return
    clearTimeout(timer.current)
    point(index)
    show(true)
    label('')
    if (!save) followGlass(root)
    timer.current = window.setTimeout(() => {
      if (press.current) held.current = true
      if (button.getAttribute('aria-expanded') === 'true') return
      label(button.getAttribute('aria-label') || '')
    }, delay)
  }
  useEffect(() => {
    window.addEventListener('blur', hide)
    return () => {
      window.removeEventListener('blur', hide)
      clearTimeout(timer.current)
    }
  }, [])

  return (
    <GlassCard className="dock rounded-full" tint={night ? 0.63 : 0.62} blur={16} optics={optics}>
      <nav
        aria-label="快捷操作"
        ref={nav}
        style={{ '--slot': slot } as CSSProperties}
        data-pointing={visible || undefined}
        onPointerOver={(e) => {
          const b = item(e.target)
          if (e.pointerType === 'mouse' && b && b !== item(e.relatedTarget)) mark(b, 260)
        }}
        onPointerLeave={() => {
          if (!press.current) hide()
        }}
        onPointerDownCapture={(e) => {
          const b = item(e.target)
          if (!b || e.button !== 0 || !e.isPrimary) return
          held.current = false
          if (e.pointerType !== 'mouse') press.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
          mark(b, holdTime)
        }}
        onPointerMove={(e) => {
          const start = press.current
          if (start?.id === e.pointerId && Math.hypot(start.x - e.clientX, start.y - e.clientY) > 12) {
            held.current = true
            hide()
          }
        }}
        onPointerUpCapture={(e) => {
          if (press.current?.id === e.pointerId) hide()
        }}
        onPointerCancel={hide}
        onContextMenu={(e) => {
          if (item(e.target)) e.preventDefault()
        }}
        onClickCapture={(e) => {
          if (!item(e.target)) return
          if (held.current && e.detail !== 0) {
            e.preventDefault()
            e.stopPropagation()
          }
          held.current = false
          hide()
        }}
        onFocus={(e) => {
          const b = item(e.target)
          if (b && !press.current && b.matches(':focus-visible')) mark(b, 0)
        }}
        onBlur={hide}
        onKeyDown={(e) => {
          if (e.key === 'Escape') hide()
        }}
      >
        <div className="dock-spot" aria-hidden="true">
          <div className="dock-lens" data-glass-host="">
            <GlassLayer
              tint={night ? 0.68 : 0.76}
              blur={8}
              optics={lens}
              slack={260}
              swell={false}
              disabled={save}
            />
          </div>
          {hint && <span className="dock-hint">{hint}</span>}
        </div>
        {children}
      </nav>
    </GlassCard>
  )
}

const shapes = {
  memories: (
    <>
      <path d="M5.3 21.2a3 3 0 0 1-1.6-2.3L1.9 9.6a3 3 0 0 1 2.4-3.5l12.9-2.5a3 3 0 0 1 3.4 1.8" />
      <rect x="7.5" y="8.2" width="18.7" height="15.9" rx="3.1" />
      <circle cx="13.2" cy="13.3" r="1.6" fill="currentColor" stroke="none" />
      <path d="m8.4 22.4 4.4-4.3a1.7 1.7 0 0 1 2.4 0l1.3 1.2 4.1-4.1a1.8 1.8 0 0 1 2.5 0l3 3" />
    </>
  ),
  music: (
    <>
      <path d="M11.2 20.8V7.7c0-1 .6-1.7 1.6-1.9l10-2.2c.8-.2 1.4.2 1.4 1.1v13.1M11.2 10.5l13-2.9" />
      <path
        fill="currentColor"
        stroke="none"
        d="M12.2 20.6c0 6-9 6.8-9 2.1 0-2.7 2.5-3.6 5.2-4.2l3.8-.8zm13-3c0 6-9 6.8-9 2.1 0-2.7 2.5-3.6 5.2-4.2l3.8-.8z"
      />
    </>
  ),
  wish: (
    <>
      <path d="M10.1 9.5c1.1 5.5 2.1 6.6 7.1 7.8-5 1.1-6 2.3-7.1 7.7C9 19.6 8 18.4 3 17.3c5-1.2 6-2.3 7.1-7.8Z" />
      <path d="M14.7 12.3 24.3 3m-6.5 11.4 6.9-5.2M12.7 9.1l4-5.2" />
    </>
  ),
  view: (
    <>
      <path d="m2.2 20.6 7.5-11a1.5 1.5 0 0 1 2.5 0l5.4 8.2 2.4-3.4a1.4 1.4 0 0 1 2.3 0l3.5 6.2a1.4 1.4 0 0 1-1.3 2.1H3.4a1.4 1.4 0 0 1-1.2-2.1Z" />
      <circle cx="20.2" cy="7.3" r="3.1" />
    </>
  ),
}

export function DockIcon({ name }: { name: keyof typeof shapes }) {
  return (
    <svg
      className="dock-icon"
      aria-hidden="true"
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[name]}
    </svg>
  )
}
