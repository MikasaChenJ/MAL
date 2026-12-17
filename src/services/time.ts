import { Lunar, LunarYear } from 'lunar-javascript'
import { CONFIG, milestones, type Person } from '../config/site.ts'

export const since = new Date(CONFIG.mainTargetDate)
export const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d: Date) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
export function birthdays(p: Person, year: number) {
  if (!p.isLunar) return [{ date: new Date(year, p.birthMonth - 1, p.birthDay), label: '' }]
  const twice = LunarYear.fromYear(year).getLeapMonth() === p.birthMonth
  // lunar-javascript encodes the leap month as a negative month number.
  return (twice ? [p.birthMonth, -p.birthMonth] : [p.birthMonth]).map((month) => {
    const d = Lunar.fromYmd(year, month, p.birthDay).getSolar()
    return {
      date: new Date(d.getYear(), d.getMonth() - 1, d.getDay()),
      label: twice ? (month < 0 ? '闰月' : '正常月') : '',
    }
  })
}
export function nextBirthday(p: Person, now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const dates = birthdays(p, now.getFullYear())
  const target = dates.find((d) => d.date >= today) ?? birthdays(p, now.getFullYear() + 1)[0]
  return {
    ...target,
    today: +target.date === +today,
    double: !!target.label,
    passedFirst: target.label === '闰月',
    passedAll: target.date.getFullYear() > now.getFullYear(),
  }
}
// Both clocks use the same wall-clock second, including the last second before midnight.
export function clockTick(timestamp: number, previous?: number) {
  const at = timestamp - (timestamp % 1000)
  return { now: new Date(at), roll: previous === at - 1000 }
}
export function splitTime(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000))
  return [Math.floor(t / 86400), Math.floor(t / 3600) % 24, Math.floor(t / 60) % 60, t % 60]
}
export type Celebration = { title: string; caption?: string; tone: 'rose' | 'gold' | 'ice' | 'lilac' }
type Occasion = { message: string; kind: string; celebration?: Celebration }
export function occasion(now: Date, days: number): Occasion | undefined {
  const birthday = CONFIG.people.find((p) => nextBirthday(p, now).today)
  if (birthday) return { message: birthday.name + '，生日快乐！', kind: 'heart' }
  const years = now.getFullYear() - since.getFullYear()
  if (years > 0 && now.getMonth() === since.getMonth() && now.getDate() === since.getDate())
    return {
      message: '相识 ' + years + ' 周年快乐',
      kind: 'fireworks',
      celebration: {
        title: '相识 ' + years + ' 周年',
        caption: CONFIG.people.map((p) => p.name).join('  ♥  '),
        tone: 'gold',
      },
    }
  if (now.getMonth() === 0 && now.getDate() === 1) return { message: '新年快乐', kind: 'fireworks' }
  if (milestones[days]) {
    const message = milestones[days]
    return {
      message,
      kind: 'heart',
      celebration: {
        title: days + ' 天',
        caption: message.split(' · ').at(-1),
        tone: days === 666 ? 'lilac' : days === 888 ? 'gold' : days === 1000 ? 'ice' : 'rose',
      },
    }
  }
  if (days > 0 && days % 100 === 0) return { message: '我们已经认识 ' + days + ' 天了', kind: 'gold' }
  for (const p of CONFIG.people) {
    const left = Math.ceil((+nextBirthday(p, now).date - +now) / 86400000)
    if (left > 0 && left <= 7)
      return { message: '距离 ' + p.name + ' 的生日还有 ' + left + ' 天', kind: 'reminder' }
  }
}
