import { DockIcon } from './Dock'
import { usePullDown } from '../hooks/useSwipe'
import { useState, useRef, useEffect } from 'react'
import { Play, Pause, SkipBack, SkipForward, ChevronDown } from 'lucide-react'
import { GlassButtonGroup, GlassButtonGroupItem } from '../components/liquid-glass'
import {
  GlassPopover,
  GlassPopoverTrigger,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverDescription,
  GlassPopoverClose,
} from '../components/liquid-glass/glass-popover'
import { RangeSlider } from '../components/liquid-glass/controls/RangeSlider'
import { toast } from '../components/liquid-glass/glass-toast'
import { CONFIG } from '../config/site'
import { pad } from '../services/time'
const playlist = CONFIG.music.playlist
function time(t: number) {
  return Math.floor(t / 60) + ':' + pad(Math.floor(t % 60))
}
function trackLength(audio: HTMLAudioElement) {
  return Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0
}
export function usePlayer() {
  const [audio] = useState(() => {
    const a = new Audio()
    a.preload = 'metadata'
    a.src = playlist[0].src
    return a
  })
  const [index, set] = useState(0)
  const [playing, status] = useState(false)
  const graph = useRef<{ ctx: AudioContext; analyser: AnalyserNode; gain: GainNode } | null>(null)
  async function play(fade = false) {
    if (!graph.current && window.AudioContext) {
      try {
        const ctx = new AudioContext()
        const analyser = ctx.createAnalyser()
        const gain = ctx.createGain()
        analyser.fftSize = 256
        ctx.createMediaElementSource(audio).connect(analyser).connect(gain).connect(ctx.destination)
        graph.current = { ctx, analyser, gain }
      } catch {
        /* Audio without a visualizer remains playable. */
      }
    }
    if (graph.current) {
      const { ctx, gain } = graph.current
      void ctx.resume().catch(() => {})
      gain.gain.cancelScheduledValues(ctx.currentTime)
      gain.gain.setValueAtTime(fade ? 0 : 1, ctx.currentTime)
      if (fade) gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 2)
    }
    try {
      await audio.play()
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.info('点开播放器，重新播放音乐')
    }
  }
  function change(step: number) {
    const next = (index + step + playlist.length) % playlist.length
    if (index !== next) {
      audio.src = playlist[next].src
      set(next)
    }
    audio.currentTime = 0
    void play()
  }
  useEffect(() => {
    audio.onplaying = () => status(true)
    audio.onpause = () => status(false)
    audio.onended = () => change(1)
    return () => {
      audio.onplaying = audio.onpause = audio.onended = null
    }
  }, [audio, index])
  return { playing, audio, track: playlist[index], play, change, graph }
}
export function Player({ player, save }: { player: ReturnType<typeof usePlayer>; save: boolean }) {
  const { playing, audio, track, play, change, graph } = player
  const [open, setOpen] = useState(false)
  const pull = usePullDown(() => setOpen(false))
  const [now, setNow] = useState(audio.currentTime)
  const [total, setTotal] = useState(() => trackLength(audio))
  useEffect(() => {
    const update = () => {
      setNow(audio.currentTime)
      setTotal(trackLength(audio))
    }
    update()
    audio.ontimeupdate = audio.onloadedmetadata = audio.ondurationchange = audio.onemptied = update
    return () => {
      audio.ontimeupdate = audio.onloadedmetadata = audio.ondurationchange = audio.onemptied = null
    }
  }, [audio])
  useEffect(() => {
    if (!playing || save || !graph.current) return
    const analyser = graph.current.analyser
    const bins = new Uint8Array(analyser.frequencyBinCount)
    let frame = 0,
      then = 0
    const draw = (ts: number) => {
      frame = requestAnimationFrame(draw)
      if (ts - then < 55 || document.hidden) return
      then = ts
      analyser.getByteFrequencyData(bins)
      document
        .querySelectorAll<HTMLElement>('.eq i')
        .forEach((bar, i) => (bar.style.transform = 'scaleY(' + (0.16 + bins[i * 4 + 2] / 300) + ')'))
      document.documentElement.style.setProperty('--bass', String(bins[2] / 360))
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      document.documentElement.style.removeProperty('--bass')
    }
  }, [playing, save])
  function seek(t: number) {
    if (!total) return
    const position = Math.max(0, Math.min(t, total))
    setNow(position)
    audio.currentTime = position
  }
  return (
    <GlassPopover from="bottom" open={open} onOpenChange={setOpen}>
      <GlassPopoverTrigger
        aria-label={playing ? '音乐播放中 · ' + track.title : '音乐播放器'}
        className="dock-item island"
        data-glass-item=""
      >
        {playing ? (
          <span className="eq dock-icon" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <i key={n} />
            ))}
          </span>
        ) : (
          <DockIcon name="music" />
        )}
      </GlassPopoverTrigger>
      <GlassPopoverContent
        {...pull}
        side="top"
        align="center"
        over="edge"
        sideOffset={18}
        className="music-panel"
      >
        <div className="album">
          <img className={playing && !save ? 'spin' : ''} src={track.cover} alt="" />
          <div>
            <GlassPopoverTitle>{track.title}</GlassPopoverTitle>
            <GlassPopoverDescription className="artist">{track.artist}</GlassPopoverDescription>
          </div>
          <GlassPopoverClose className="close" aria-label="收起播放器">
            <ChevronDown size={18} />
          </GlassPopoverClose>
        </div>
        <div className="progress">
          {save || !total ? (
            <input
              disabled={!total}
              aria-label="播放进度"
              type="range"
              min="0"
              max={total || 1}
              step=".1"
              value={now}
              onChange={(e) => seek(+e.target.value)}
            />
          ) : (
            <RangeSlider
              size="sm"
              label="播放进度"
              color="#397691"
              min={0}
              max={total}
              value={now}
              onChange={seek}
              step={0.1}
              startIcon="none"
              endIcon="none"
              showValue={false}
            />
          )}
          <div>
            <span>{time(now)}</span>
            <span>{total ? time(total) : '--:--'}</span>
          </div>
        </div>
        <GlassButtonGroup className="controls" aria-label="音乐控制" size="lg">
          <GlassButtonGroupItem aria-label="上一首" onClick={() => change(-1)}>
            <SkipBack fill="currentColor" />
          </GlassButtonGroupItem>
          <GlassButtonGroupItem
            aria-label={playing ? '暂停' : '播放'}
            onClick={() => {
              if (playing) audio.pause()
              else void play()
            }}
          >
            {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          </GlassButtonGroupItem>
          <GlassButtonGroupItem aria-label="下一首" onClick={() => change(1)}>
            <SkipForward fill="currentColor" />
          </GlassButtonGroupItem>
        </GlassButtonGroup>
      </GlassPopoverContent>
    </GlassPopover>
  )
}
