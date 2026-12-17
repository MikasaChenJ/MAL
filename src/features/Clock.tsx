import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { sweepPage } from '../components/liquid-glass/glass-sweep'
import { Heart, ArrowLeft } from 'lucide-react'
import { GlassCard, GlassButton, GlassTabs, GlassBadge } from '../components/liquid-glass'
import { GlassToaster, toast } from '../components/liquid-glass/glass-toast'
import { CONFIG, GALLERY_CONFIG, type Mode } from '../config/site'
import { clockTick, dayKey, nextBirthday, occasion, pad, since, splitTime } from '../services/time'
import { useClockSwipe } from '../hooks/useSwipe'
import { Meteor } from '../effects/Meteor'
import { useDepth, type Tilt } from '../hooks/useDepth'
import { illuminate } from '../effects/Starlight'
import { burst } from '../effects/Scene'

const options = [
  { value: 'together' as const, label: '我们' },
  ...CONFIG.people.map((p) => ({ value: p.key, label: p.name })),
]
const labels = ['天', '小时', '分钟', '秒']
const optics = {
  borderColor: '#ffffff',
  borderAlpha: 0.58,
  borderWidth: 1.25,
  dispersion: 0.12,
  cursorLight: true,
  light: 0.28,
  refraction: 1.15,
}

const digitsFor = (n: number, unit: number) => (unit ? pad(n) : String(n))

function Digits({ ms, down, roll }: { ms: number; down: boolean; roll: boolean }) {
  // A newly selected clock has no previous tick to animate from.
  const [initial] = useState(ms)
  const values = splitTime(ms)
  const previous = roll && ms !== initial ? splitTime(ms + (down ? 1000 : -1000)) : values
  return (
    <div
      className="digits"
      role="timer"
      data-down={down || undefined}
      aria-label={values.map((n, i) => n + labels[i]).join(' ')}
    >
      {values.map((n, i) => {
        const before = digitsFor(previous[i], i)
        const after = digitsFor(n, i)
        return (
          <div aria-hidden="true" className="unit" key={i}>
            <div className="numeral">
              {Array.from(after, (digit, j) => {
                const old = before.at(j - after.length)
                return (
                  <span className="clock-cell" key={after.length - j}>
                    <span key={digit} data-from={old !== digit ? old : undefined}>
                      {digit}
                    </span>
                  </span>
                )
              })}
            </div>
            <span className="unit-label">{labels[i]}</span>
          </div>
        )
      })}
    </div>
  )
}
export function Clock({
  tilt,
  save,
  night,
  wishing,
  onWish,
}: {
  tilt: Tilt
  save: boolean
  night: boolean
  wishing: boolean
  onWish: () => void
}) {
  const [mode, set] = useState<Mode>('together')
  const [{ now, roll }, tick] = useState(() => clockTick(Date.now()))
  useEffect(() => {
    let id: number
    function update(resume = false) {
      clearTimeout(id)
      if (document.hidden) return
      const timestamp = Date.now()
      tick((last) => clockTick(timestamp, resume ? undefined : +last.now))
      // Re-align every tick. A late frame must never start a queue of missed animations.
      id = window.setTimeout(update, 1000 - (timestamp % 1000))
    }
    const sync = () => update(true)
    sync()
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('pageshow', sync)
    return () => {
      clearTimeout(id)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pageshow', sync)
    }
  }, [])
  const date = dayKey(now)
  const days = splitTime(+now - +since)[0]
  const special = useMemo(() => occasion(now, days), [date, days])
  const who = CONFIG.people.find((p) => p.key === mode)
  const birthday = useMemo(() => who && nextBirthday(who, now), [date, who])
  useEffect(() => {
    if (!special) return
    const key = 'mal.special.' + (special.celebration ? '' : date) + special.message
    try {
      if (sessionStorage.getItem(key)) return
    } catch {}
    const timeout = setTimeout(() => {
      if (special.celebration) illuminate(special.celebration)
      else {
        toast.success(special.message)
        if (special.kind !== 'reminder') burst(special.kind)
      }
      try {
        sessionStorage.setItem(key, '1')
      } catch {}
    }, 900)
    return () => clearTimeout(timeout)
  }, [special, date])
  const hero = useRef<HTMLElement>(null)
  const revision = useRef(0)
  useEffect(
    () => () => {
      revision.current++
    },
    [],
  )
  function choose(next: Mode, source?: HTMLElement) {
    const ticket = ++revision.current
    if (next === mode) return
    const p = CONFIG.people.find((person) => person.key === next)
    const page =
      p?.key === 'linlin' && nextBirthday(p, now).today
        ? GALLERY_CONFIG.find((item) => item.pageUrl === 'archives/' + now.getFullYear() + '/index.html')
        : undefined
    const change = () => {
      if (ticket !== revision.current) return
      revision.current++
      if (page) location.assign(page.pageUrl)
      else set(next)
    }
    const tab = options.findIndex((option) => option.value === next)
    const control = source ?? hero.current?.querySelectorAll('.mode-tabs button')[tab]
    if (!save && control) {
      const box = control.getBoundingClientRect()
      const colors =
        next === 'linlin'
          ? ['#865b94', '#ec90a1', '#ffcbb1', '#fffbed']
          : ['#27527d', '#51a6c5', '#96e3dc', '#f5fbff']
      // Keep the tab bar interactive, even if a previous transition is finishing.
      try {
        if (
          sweepPage({
            from: 'center',
            at: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
            colors,
            work: Promise.resolve(),
            change: () => flushSync(change),
            tune: {
              run: 620,
              gather: 90,
              wave: {
                anticipation: 0.09,
                travel: 0.68,
                linger: 0.18,
                rimFade: 0.32,
                hairlineLinger: 0.18,
                hairlineFade: 0.28,
                particleLife: 0.48,
              },
            },
          })
        ) {
          window.setTimeout(change, 1500)
          return
        }
      } catch {
        /* Interrupted view transitions must never block navigation. */
      }
    }
    change()
  }
  useClockSwipe((step) => {
    const i = options.findIndex((o) => o.value === mode)
    choose(options[(i + step + options.length) % options.length].value)
  })
  const subtitle = birthday?.today
    ? '今天是你的生日'
    : birthday
      ? '距离' + (birthday.label || '') + '生日还有'
      : '我们已经认识了'
  return (
    <main className="hero" ref={hero}>
      {night && !wishing && !save && <Meteor onWish={onWish} />}
      <ClockPanel tilt={tilt} save={save} night={night}>
        {who && (
          <GlassButton
            className="back"
            size="sm"
            aria-label="返回主页"
            onClick={(e) => choose('together', e.currentTarget)}
          >
            <ArrowLeft />
          </GlassButton>
        )}
        <div className="since">
          <Heart size={12} fill="currentColor" />
          {special ? (
            <GlassBadge className="event-badge">{special.message}</GlassBadge>
          ) : birthday ? (
            dayKey(birthday.date).replaceAll('-', '.')
          ) : (
            'SINCE ' + dayKey(since).replaceAll('-', '.')
          )}
        </div>
        <div key={mode}>
          <h1 className="names">
            {who ? (
              who.name
            ) : (
              <>
                <GlassButton
                  className="person"
                  tint={0.25}
                  onClick={(e) => choose('mikasa', e.currentTarget)}
                  aria-label={'查看 ' + CONFIG.people[0].name + ' 的生日倒计时'}
                >
                  {CONFIG.people[0].name}
                </GlassButton>
                <i>&amp;</i>
                <GlassButton
                  className="person"
                  tint={0.25}
                  onClick={(e) => choose('linlin', e.currentTarget)}
                  aria-label={'查看 ' + CONFIG.people[1].name + ' 的生日倒计时'}
                >
                  {CONFIG.people[1].name}
                </GlassButton>
              </>
            )}
          </h1>
          <p className="caption">{subtitle}</p>
          {birthday?.today ? (
            <div className="wish">
              {who?.key === 'linlin'
                ? 'Happy Birthday, ' + who.name + '! 🎉'
                : '祝 ' + who?.name + ' 生日快乐~🎂'}
            </div>
          ) : (
            <Digits
              roll={roll}
              down={!!birthday}
              ms={birthday ? +birthday.date - +now : +now - +since}
            />
          )}
          {birthday?.double && (
            <small className="leap">
              {birthday.passedFirst
                ? '第一个生日已经过啦～'
                : birthday.passedAll
                  ? '明年有两个生日哦～'
                  : '今年你有两个生日哦～'}
            </small>
          )}
        </div>
        <GlassTabs<Mode>
          aria-label="切换计时器"
          value={mode}
          options={options}
          size="lg"
          className="mode-tabs"
          highlightClassName="bg-white/80 shadow-sm"
          onValueChange={(value) => choose(value)}
        />
      </ClockPanel>
      <GlassToaster
        side="top"
        align="center"
        offset={80}
        gather={!save}
        title="我们的时光"
        labels={{ less: '收起', clear: '清空' }}
      />
    </main>
  )
}

function ClockPanel({
  tilt,
  save,
  night,
  children,
}: {
  tilt: Tilt
  save: boolean
  night: boolean
  children: React.ReactNode
}) {
  const strength = useDepth(save, tilt)
  const lens = useMemo(
    () => ({
      ...optics,
      refraction: optics.refraction + strength * 0.038,
      dispersion: optics.dispersion + strength * 0.018,
      light: optics.light + strength * 0.026,
    }),
    [strength],
  )
  const className = 'clock rounded-[42px]'
  return save ? (
    <div className={className}>{children}</div>
  ) : (
    <GlassCard className={className} tint={night ? 0.78 : 0.54} optics={lens} blur={11}>
      {children}
    </GlassCard>
  )
}
