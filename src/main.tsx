import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  CloudSun,
  CloudRain,
  CloudSnow,
  Cloud,
  Sun,
  CloudLightning,
  Download,
  RotateCcw,
} from 'lucide-react'
import {
  GlassActionButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupText,
  GlassStyles,
} from './components/liquid-glass'
import { toast } from './components/liquid-glass/glass-toast'
import { Scene } from './effects/Scene'
import { useQuality } from './hooks/useQuality'
import { Clock } from './features/Clock'
import { Timeline } from './features/Timeline'
import { Player, usePlayer } from './features/Player'
import { Opening } from './features/Opening'
import { CONFIG } from './config/site'
import { json, loadWeather, type Weather } from './services/weather'
import '@fontsource-variable/manrope'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import './styles/site.css'

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
function App() {
  const [opening, show] = useState(() => {
    try {
      return !sessionStorage.getItem('mal.entered')
    } catch {
      return true
    }
  })
  const [weather, setWeather] = useState<Weather>({
    city: CONFIG.app.defaultWeatherCity.name,
    info: '天气加载中',
  })
  const [hour, setHour] = useState(new Date().getHours())
  const [quote, setQuote] = useState({ text: CONFIG.footer.description, from: '' })
  const [installer, setInstaller] = useState<InstallEvent | null>(null)
  const player = usePlayer()
  const quality = useQuality()
  const save = quality === 'save'
  useEffect(() => {
    const refresh = () => {
      setHour(new Date().getHours())
      void loadWeather(setWeather)
    }
    refresh()
    const id = setInterval(refresh, 1800000)
    const clock = setInterval(() => setHour(new Date().getHours()), 60000)
    const onVisible = () => {
      if (!document.hidden) setHour(new Date().getHours())
    }
    document.addEventListener('visibilitychange', onVisible)
    json(CONFIG.api.hitokoto)
      .then((q) => {
        if (q.hitokoto)
          setQuote({
            text: '“' + q.hitokoto + '”',
            from: q.from ? (q.from_who || '') + '《' + q.from + '》' : '',
          })
      })
      .catch(() => {})
    function prompt(e: Event) {
      if (CONFIG.app.enableInstallPrompt) {
        e.preventDefault()
        setInstaller(e as InstallEvent)
      }
    }
    function installed() {
      setInstaller(null)
      toast.success('已添加到主屏幕')
    }
    window.addEventListener('beforeinstallprompt', prompt)
    window.addEventListener('appinstalled', installed)
    return () => {
      clearInterval(id)
      clearInterval(clock)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('beforeinstallprompt', prompt)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])
  const WeatherIcon = weather.info.includes('雨')
    ? CloudRain
    : weather.info.includes('雪')
      ? CloudSnow
      : weather.info === '雷暴'
        ? CloudLightning
        : weather.info === '晴朗'
          ? Sun
          : weather.info === '多云'
            ? Cloud
            : CloudSun
  function enter() {
    show(false)
    try {
      sessionStorage.setItem('mal.entered', '1')
    } catch {}
  }
  return (
    <div className="site" data-quality={quality}>
      <GlassStyles />
      <Scene quality={quality} weather={weather.info} hour={hour} opening={opening} />
      {opening ? (
        <Opening enter={enter} play={() => void player.play(true)} low={save} />
      ) : (
        <>
          <header className="topbar">
            <div className="brand">
              <img src="./image/mal-mark.svg" alt="MAL" />
              <span>Our Days</span>
            </div>
            <div className="tools">
              <GlassButtonGroup aria-label="天气和开场" className="weather" size="lg" tint={0.52}>
                <GlassButtonGroupText>
                  <WeatherIcon />
                  <span className="city">{weather.city}</span>
                  {weather.temp != null ? weather.temp + '°' : ''}
                  <span className="desc">{weather.info}</span>
                </GlassButtonGroupText>
                <GlassButtonGroupItem
                  reveal="重播开场"
                  onClick={() => {
                    player.audio.pause()
                    show(true)
                  }}
                >
                  <RotateCcw />
                </GlassButtonGroupItem>
              </GlassButtonGroup>
              <Timeline save={save} />
            </div>
          </header>
          <Clock save={save} />
          <footer>
            <div className="music">
              <Player player={player} save={save} />
            </div>
            <div className="quote" title={CONFIG.footer.description}>
              <p>{quote.text}</p>
              {quote.from && <small>{quote.from}</small>}
            </div>
            <div className="signature">
              {installer && (
                <GlassActionButton
                  onAction={async () => {
                    await installer.prompt()
                    await installer.userChoice
                    setInstaller(null)
                  }}
                  icon={<Download />}
                  size="sm"
                  pendingLabel="安装中"
                >
                  安装到主屏幕
                </GlassActionButton>
              )}
              <div title={CONFIG.footer.description}>{CONFIG.footer.copyright}</div>
            </div>
          </footer>
        </>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => console.warn('无法启用离线访问'))
  })
