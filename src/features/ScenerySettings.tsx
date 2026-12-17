import { DockIcon } from './Dock'
import { useState } from 'react'
import { CONFIG } from '../config/site'
import { Drift } from '../effects/Scene'
import { X } from 'lucide-react'
import type { Tilt } from '../hooks/useDepth'
import { GlassButton, GlassTabs } from '../components/liquid-glass'
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogClose,
  GlassDialogDescription,
  GlassDialogTitle,
  GlassDialogTrigger,
} from '../components/liquid-glass/glass-dialog'
import { lights, seasons, type Preferences, type Scenery } from '../services/scenery'
import { usePullDown } from '../hooks/useSwipe'

function options<T extends string>(items: Record<T, string>) {
  return (Object.keys(items) as T[]).map((value) => ({ value, label: items[value] }))
}
const lightOptions = options(lights),
  seasonOptions = options(seasons)
const effects = { spring: '樱花', summer: '流萤', autumn: '枫叶', winter: '飘雪' }
export function ScenerySettings({
  save,
  tilt,
  prefs,
  scene,
  change,
}: {
  save: boolean
  tilt: Tilt
  prefs: Preferences
  scene: Scenery
  change: (next: Preferences) => void
}) {
  const [open, set] = useState(false)
  const pull = usePullDown(() => set(false))
  return (
    <GlassDialog open={open} onOpenChange={set}>
      <GlassDialogTrigger asChild>
        <button type="button" className="dock-item vistas" aria-label="风景" data-glass-item="">
          <DockIcon name="view" />
        </button>
      </GlassDialogTrigger>
      <GlassDialogContent {...pull} className="studio" tint={0.87} blur={16}>
        <div className="pane-heading">
          <GlassDialogTitle>窗外的风景</GlassDialogTitle>
          <GlassDialogClose className="close" aria-label="关闭风景">
            <X />
          </GlassDialogClose>
        </div>
        <div className="pane-body">
          <div className={'preview-sky ' + scene.light + ' ' + scene.season} aria-hidden="true">
            <img className="landscape" src={CONFIG.backgrounds.desktop} alt="" />
            <div className="sunlight" />
            {scene.light === 'night' && <div className="stars" />}
            {!save && <Drift kind={scene.season} high={false} />}
            <span>
              {lights[scene.light]} · {effects[scene.season]}
            </span>
          </div>
          <div className="scene-row">
            <b>晨昏</b>
            <GlassTabs
              aria-label="选择时段"
              value={prefs.light}
              options={lightOptions}
              size="lg"
              onValueChange={(light) => change({ ...prefs, light })}
            />
          </div>
          <div className="scene-row">
            <b>四季</b>
            <GlassTabs
              aria-label="选择季节"
              value={prefs.season}
              options={seasonOptions}
              size="lg"
              onValueChange={(season) => change({ ...prefs, season })}
            />
          </div>
          {tilt.supported && (
            <GlassButton
              className="tilt-toggle"
              aria-pressed={tilt.enabled}
              disabled={tilt.pending}
              onClick={tilt.toggle}
            >
              {tilt.pending ? '等待授权…' : tilt.enabled ? '关闭重力感应' : '开启重力感应'}
            </GlassButton>
          )}
          <GlassDialogDescription>
            自动模式跟随设备时间和月份。夜晚，轻点流星就能许愿。
          </GlassDialogDescription>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  )
}
