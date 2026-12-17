import { DockIcon } from './Dock'
import { useState } from 'react'
import { Star, Sparkles, X } from 'lucide-react'
import { GlassButton } from '../components/liquid-glass'
import { GlassInput } from '../components/liquid-glass/glass-input'
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogClose,
  GlassDialogDescription,
  GlassDialogTitle,
  GlassDialogTrigger,
} from '../components/liquid-glass/glass-dialog'
import { toast } from '../components/liquid-glass/glass-toast'
import { burst } from '../effects/Scene'
import { usePullDown } from '../hooks/useSwipe'

const wishKey = 'mal.wish.v1'
function lastWish() {
  try {
    return localStorage.getItem(wishKey) ?? ''
  } catch {
    return ''
  }
}
function WishForm({ close }: { close: () => void }) {
  const [saved] = useState(lastWish)
  const [wish, edit] = useState(saved)
  const [remove, confirm] = useState(false)
  const [error, report] = useState(false)
  function finish() {
    try {
      if (remove) localStorage.removeItem(wishKey)
      else localStorage.setItem(wishKey, wish.trim())
    } catch {
      report(true)
      return
    }
    close()
    toast.success(remove ? '愿望已删除' : '愿你的心愿如期实现')
    if (!remove) burst('fireworks')
  }
  return (
    <div className="pane-body">
      <div className="wish-sky" aria-hidden="true">
        <Star fill="#fff6c6" />
      </div>
      <GlassDialogDescription>
        {remove
          ? '要删除这台设备上保存的愿望吗？'
          : '在这里留一个愿望。仅保存在当前浏览器，清除网站数据后会消失。'}
      </GlassDialogDescription>
      {error && <p role="alert">无法更改愿望，请检查浏览器的存储权限。</p>}
      {remove ? (
        <div className="wish-actions">
          <GlassButton onClick={() => confirm(false)}>取消</GlassButton>
          <GlassButton onClick={finish} className="danger">
            确认删除
          </GlassButton>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (wish.trim()) finish()
          }}
        >
          <GlassInput
            aria-label="我的愿望"
            className="w-full"
            size="lg"
            clearLabel="清空输入"
            value={wish}
            onValueChange={edit}
            placeholder="希望我们一起……"
            autoComplete="off"
            maxLength={100}
          />
          <div className="wish-actions">
            {saved && <GlassButton onClick={() => confirm(true)}>删除</GlassButton>}
            <GlassButton
              className="wish-submit"
              material="tinted"
              type="submit"
              icon={<Sparkles />}
              disabled={!wish.trim() || wish.trim() === saved}
            >
              {saved ? '更新愿望' : '许下愿望'}
            </GlassButton>
          </div>
        </form>
      )}
    </div>
  )
}
export function Wish({ open, set }: { open: boolean; set: (v: boolean) => void }) {
  const close = () => set(false)
  const pull = usePullDown(close)
  return (
    <GlassDialog open={open} onOpenChange={set}>
      <GlassDialogTrigger asChild>
        <button type="button" className="dock-item starlight" aria-label="流星许愿" data-glass-item="">
          <DockIcon name="wish" />
        </button>
      </GlassDialogTrigger>
      <GlassDialogContent className="studio wishes" tint={0.87} blur={16} {...pull}>
        <div className="pane-heading">
          <GlassDialogTitle>流星许愿</GlassDialogTitle>
          <GlassDialogClose className="close" aria-label="关闭许愿">
            <X />
          </GlassDialogClose>
        </div>
        <WishForm close={close} />
      </GlassDialogContent>
    </GlassDialog>
  )
}
