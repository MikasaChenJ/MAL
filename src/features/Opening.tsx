import { useEffect, useRef } from 'react'
import { ChevronRight } from 'lucide-react'
import { GlassButton, GlassSlideToConfirm, GlassBadge } from '../components/liquid-glass'
import { pullPage, sweepFrom, sweepPage } from '../components/liquid-glass/glass-sweep'
import { flushSync } from 'react-dom'
import { dayKey, since } from '../services/time'
import { CONFIG } from '../config/site'

export function Opening({ enter, play, low }: { enter: () => void; play: () => void; low: boolean }) {
  const track = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  useEffect(() => {
    const slider = track.current?.querySelector('[role=slider]')
    if (slider && !low) return pullPage(slider)
  }, [low])
  function unlock() {
    if (busy.current) return
    busy.current = true
    play()
    const slider = track.current?.querySelector('[role=slider]')
    let done = false
    const change = () => {
      if (!done) {
        done = true
        flushSync(enter)
      }
    }
    if (!low && slider) {
      try {
        if (
          sweepPage({
            ...sweepFrom(slider, 'bottom'),
            colors: ['#346aab', '#55bed2', '#ffbeb2', '#fff5dd'],
            work: Promise.resolve(),
            change,
          })
        ) {
          window.setTimeout(change, 3200)
          return
        }
      } catch {
        /* The slide still opens the home screen without WebGL. */
      }
    }
    requestAnimationFrame(change)
  }
  return (
    <main className="opening">
      <div className="skip">
        <GlassButton onClick={enter} size="md" tint={0.35} icon={<ChevronRight />}>
          跳过
        </GlassButton>
      </div>
      <div className="intro-title">
        <img src="./image/mal-mark.svg" alt="MAL" />
        <h1>Our Days</h1>
        <div className="dedication" data-sweep-above="">
          {low ? (
            <>
              {CONFIG.people[0].name} <span>✦</span> {CONFIG.people[1].name}
            </>
          ) : (
            <GlassBadge className="dedication-badge" tint={0.38} dotColor="#ffcfb5" speed={0.085}>
              {CONFIG.people[0].name +
                '  ♥  ' +
                CONFIG.people[1].name +
                '  ·  SINCE ' +
                dayKey(since).replaceAll('-', '.')}
            </GlassBadge>
          )}
        </div>
      </div>
      <div className="unlock" ref={track} data-sweep-keep="">
        <GlassSlideToConfirm
          size="lg"
          onConfirm={unlock}
          className="slide"
          fillClassName="bg-[#427684]"
          pendingLabel="开启中"
          successLabel="欢迎回来"
        >
          滑动开启我们的故事
        </GlassSlideToConfirm>
        <small>开启后播放音乐 · 可静音跳过</small>
      </div>
    </main>
  )
}
