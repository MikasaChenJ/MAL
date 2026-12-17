import { usePullDown } from '../hooks/useSwipe'
import { useEffect, useState } from 'react'
import { Download, Share, PlusSquare, Check, X } from 'lucide-react'
import { GlassActionButton } from '../components/liquid-glass'
import {
  GlassDialog,
  GlassDialogTrigger,
  GlassDialogContent,
  GlassDialogTitle,
  GlassDialogDescription,
  GlassDialogClose,
} from '../components/liquid-glass/glass-dialog'
import { toast } from '../components/liquid-glass/glass-toast'
import { installRoute } from '../services/install'
import { CONFIG } from '../config/site'

type InstallEvent = Event & {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
function standalone() {
  return (
    matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  )
}

// Listen even while the opening slide is on screen. The browser prompt can only be used once.
export function useInstall() {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null)
  const [running, setRunning] = useState(standalone)
  const [installed, setInstalled] = useState(false)
  useEffect(() => {
    if (!CONFIG.app.enableInstallPrompt) return
    const media = matchMedia('(display-mode: standalone)')
    const sync = () => setRunning(standalone())
    function available(event: Event) {
      if (standalone()) return
      event.preventDefault()
      setPrompt(event as InstallEvent)
    }
    function done() {
      setInstalled(true)
      setPrompt(null)
      toast.success('已添加到主屏幕')
    }
    media.addEventListener('change', sync)
    window.addEventListener('pageshow', sync)
    window.addEventListener('beforeinstallprompt', available)
    window.addEventListener('appinstalled', done)
    return () => {
      media.removeEventListener('change', sync)
      window.removeEventListener('pageshow', sync)
      window.removeEventListener('beforeinstallprompt', available)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  const route = installRoute({
    enabled: CONFIG.app.enableInstallPrompt,
    standalone: running || installed,
    hasPrompt: !!prompt,
    userAgent: navigator.userAgent,
    touchPoints: navigator.maxTouchPoints,
  })
  async function install() {
    if (!prompt) return
    try {
      await prompt.prompt()
      const { outcome } = await prompt.userChoice
      if (outcome === 'accepted') setInstalled(true)
    } catch {
      toast.info('暂时无法安装，请从浏览器菜单重试')
    } finally {
      setPrompt((current) => (current === prompt ? null : current))
    }
  }
  return { route, install }
}

export function Install({ route, install }: ReturnType<typeof useInstall>) {
  const [open, setOpen] = useState(false)
  const pull = usePullDown(() => setOpen(false))
  if (route === 'hidden') return null
  if (route === 'native')
    return (
      <GlassActionButton
        onAction={install}
        aria-label="安装 Our Days"
        icon={<Download />}
        size="md"
        pendingLabel="等待确认"
        className="install-native"
      >
        安装
      </GlassActionButton>
    )
  return (
    <GlassDialog open={open} onOpenChange={setOpen}>
      <GlassDialogTrigger
        aria-label="添加到主屏幕"
        className="install-guide"
        icon={<Download />}
        iconPosition="start"
        tint={0.72}
      >
        添加到主屏幕
      </GlassDialogTrigger>
      <GlassDialogContent {...pull} className="install-sheet" tint={0.85} blur={16}>
        <div className="install-heading">
          <img src="./image/pwa-v2/apple-touch-icon.png" alt="" />
          <div>
            <GlassDialogTitle>添加到主屏幕</GlassDialogTitle>
            <GlassDialogDescription>Our Days</GlassDialogDescription>
          </div>
          <GlassDialogClose className="close" aria-label="关闭安装指引">
            <X size={18} />
          </GlassDialogClose>
        </div>
        <ol>
          <li>
            <Share />
            <div>
              <strong>在 Safari 中打开本站</strong>
              <p>轻点工具栏的共享按钮，或从页面菜单中选择「共享」。</p>
            </div>
          </li>
          <li>
            <PlusSquare />
            <div>
              <strong>选择「添加到主屏幕」</strong>
              <p>如果没看到，向下滚动到「编辑操作」中添加这一选项。</p>
            </div>
          </li>
          <li>
            <Check />
            <div>
              <strong>轻点「添加」</strong>
              <p>如果有「作为网页 App 打开」开关，请先打开它。</p>
            </div>
          </li>
        </ol>
      </GlassDialogContent>
    </GlassDialog>
  )
}
