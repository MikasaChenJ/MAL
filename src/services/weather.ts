import { CONFIG } from '../config/site'
const { app } = CONFIG
type Place = typeof app.defaultWeatherCity & { timestamp?: number }
export type Weather = { temp?: number; info: string; city: string; timestamp?: number }
const keys = ['mal.weather.v2', 'mal.location.v2']
function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* Private mode */
  }
}
export function weatherDesc(code: number) {
  if (code === 0) return '晴朗'
  if (code <= 3) return '多云'
  if (code === 45 || code === 48) return '有雾'
  if (code >= 95) return '雷暴'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '下雪'
  if (code >= 51 && code <= 82) return '下雨'
  return '天气未知'
}
export async function json(url: string, timeout = 4500) {
  const controller = new AbortController()
  const task = setTimeout(() => controller.abort(), timeout)
  try {
    const r = await fetch(url, { signal: controller.signal })
    if (!r.ok) throw Error('请求失败')
    return await r.json()
  } finally {
    clearTimeout(task)
  }
}
export async function loadWeather(render: (w: Weather) => void) {
  const cached = read<Weather>(keys[0])
  const place = read<Place>(keys[1])
  const current =
    place &&
    Date.now() - (place.timestamp || 0) < app.locationCacheDays * 86400000 &&
    Number.isFinite(place.latitude) &&
    Number.isFinite(place.longitude)
      ? place
      : app.defaultWeatherCity
  const valid =
    cached &&
    Number.isFinite(cached.temp) &&
    typeof cached.city === 'string' &&
    typeof cached.info === 'string'
  if (valid) render(cached)
  let version = 0
  async function update(p: Place) {
    const id = ++version
    try {
      const { current: data } = await json(
        'https://api.open-meteo.com/v1/forecast?latitude=' +
          p.latitude +
          '&longitude=' +
          p.longitude +
          '&current=temperature_2m,weather_code&timezone=auto',
      )
      if (!Number.isFinite(data?.temperature_2m)) throw Error()
      const w = {
        temp: Math.round(data.temperature_2m),
        info: weatherDesc(data.weather_code),
        city: p.name,
        timestamp: Date.now(),
      }
      if (id === version) {
        save(keys[0], w)
        render(w)
      }
    } catch {
      if (!valid && id === version) render({ city: p.name, info: '天气暂不可用' })
    }
  }
  if (!valid || Date.now() - (cached.timestamp || 0) > app.weatherCacheMinutes * 60000)
    void update(current)
  try {
    const geo = await json('https://get.geojs.io/v1/ip/geo.json', app.geoIpTimeoutMs)
    const next = {
      name: geo.city || current.name,
      latitude: Number(geo.latitude),
      longitude: Number(geo.longitude),
      timestamp: Date.now(),
    }
    if (!Number.isFinite(next.latitude) || !Number.isFinite(next.longitude)) return
    save(keys[1], next)
    if (
      current.name !== next.name ||
      Math.abs(current.latitude - next.latitude) > 0.08 ||
      Math.abs(current.longitude - next.longitude) > 0.08
    )
      void update(next)
  } catch {
    /* Keep the cached city. */
  }
}
