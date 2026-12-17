import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CloudSun, CloudRain, CloudSnow, Cloud, Sun, CloudLightning, RotateCcw } from 'lucide-react'
import {
  GlassCard,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupText,
  GlassStyles,
} from './components/liquid-glass'
import { ScenerySettings } from './features/ScenerySettings'
import { readScenery, resolveScenery, sceneryKey, type Preferences } from './services/scenery'
import { Wish } from './features/Wish'
import { toast } from './components/liquid-glass/glass-toast'
import { Install, useInstall } from './features/Install'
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
import './styles/dock.css'
import './styles/scenery.css'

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
  const [now, setNow] = useState(() => new Date())
  const [prefs, setPrefs] = useState(readScenery)
  const scene = resolveScenery(now, prefs)
  const [wishing, wish] = useState(false)
  function changeScene(next: Preferences) {
    setPrefs(next)
    try {
      localStorage.setItem(sceneryKey, JSON.stringify(next))
    } catch {
      toast.info('风景设置仅在本次打开时生效')
    }
  }
  const [quote, setQuote] = useState({ text: CONFIG.footer.description, from: '' })
  const installer = useInstall()
  const player = usePlayer()
  const quality = useQuality()
  const save = quality === 'save'
  useEffect(() => {
    const refresh = () => {
      setNow(new Date())
      void loadWeather(setWeather)
    }
    refresh()
    const id = setInterval(refresh, 1800000)
    const clock = setInterval(() => setNow(new Date()), 60000)
    const onVisible = () => {
      if (!document.hidden) setNow(new Date())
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
    return () => {
      clearInterval(id)
      clearInterval(clock)
      document.removeEventListener('visibilitychange', onVisible)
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
    <div className="site" data-quality={quality} data-light={scene.light}>
      <GlassStyles />
      <Scene
        quality={quality}
        weather={prefs.season === 'auto' ? weather.info : ''}
        scene={scene}
        opening={opening}
      />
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
              <Install {...installer} />
            </div>
          </header>
          <Clock
            save={save}
            night={scene.light === 'night'}
            wishing={wishing}
            onWish={() => wish(true)}
          />
          <footer>
            <GlassCard
              className="quote rounded-[24px]"
              tint={0.58}
              blur={10}
              title={CONFIG.footer.description}
            >
              <p>{quote.text}</p>
              {quote.from && <small>{quote.from}</small>}
            </GlassCard>
            <GlassCard
              className="dock rounded-full"
              tint={0.69}
              blur={14}
              optics={{ borderAlpha: 0.65, borderColor: '#ffffff', borderWidth: 1.2, refraction: 1.25 }}
            >
              <nav aria-label="快捷操作">
                <Timeline save={save} />
                <Player player={player} save={save} />
                <Wish open={wishing} set={wish} />
                <ScenerySettings save={save} prefs={prefs} change={changeScene} scene={scene} />
              </nav>
            </GlassCard>
            <div className="signature">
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
