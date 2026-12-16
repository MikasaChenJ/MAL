import { useRef, useState } from 'react'
import { ArrowUpRight, History, X } from 'lucide-react'
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogTitle,
  GlassDialogDescription,
  GlassDialogTrigger,
  GlassDialogClose,
} from '../components/liquid-glass/glass-dialog'
import {
  GlassAccordion,
  GlassAccordionList,
  GlassAccordionItem,
  GlassAccordionTrigger,
  GlassAccordionContent,
  GlassAccordionClose,
} from '../components/liquid-glass/glass-accordion'
import { sweepFrom, sweepPage } from '../components/liquid-glass/glass-sweep'
import { GALLERY_CONFIG } from '../config/site'
const sorted = [...GALLERY_CONFIG].sort((a, b) => b.date.localeCompare(a.date))
const years = [...new Set(sorted.map((i) => i.date.slice(0, 4)))]
export function Timeline({ save }: { save: boolean }) {
  const [open, set] = useState(false)
  const y = useRef<number | null>(null)
  return (
    <GlassDialog open={open} onOpenChange={set}>
      <GlassDialogTrigger
        aria-label="回忆时间线"
        size="lg"
        iconPosition="start"
        icon={<History />}
        tint={0.55}
        className="history"
      >
        回忆时间线
      </GlassDialogTrigger>
      <GlassDialogContent
        className="timeline"
        tint={0.83}
        blur={18}
        onTouchStart={(e) => {
          y.current = e.touches[0].clientY
        }}
        onTouchEnd={(e) => {
          if (
            y.current !== null &&
            e.changedTouches[0].clientY - y.current > 80 &&
            e.currentTarget.scrollTop < 8
          )
            set(false)
          y.current = null
        }}
      >
        <div className="timeline-heading">
          <GlassDialogTitle>回忆时间线</GlassDialogTitle>
          <GlassDialogClose aria-label="关闭回忆时间线" className="close">
            <X size={18} />
          </GlassDialogClose>
        </div>
        <GlassDialogDescription>
          每一年的特别页面都会留在这里。选择一个日期，重新打开当时的故事。
        </GlassDialogDescription>
        <div
          className="stories"
          onTouchStart={(e) => {
            if (e.currentTarget.scrollTop > 0) {
              y.current = null
              e.stopPropagation()
            }
          }}
        >
          {!years.length && <p>回忆时间线还没有内容。</p>}
          <GlassAccordion className="year-list">
            <GlassAccordionList>
              {years.map((year) => (
                <GlassAccordionItem key={year} value={year}>
                  <GlassAccordionTrigger>{year} 年</GlassAccordionTrigger>
                  <GlassAccordionContent className="entries">
                    {sorted
                      .filter((i) => i.date.startsWith(year))
                      .map((item) => (
                        <a
                          className="entry"
                          key={item.pageUrl}
                          href={'./' + item.pageUrl}
                          onClick={(e) => {
                            if (save || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                            const link = e.currentTarget
                            let leaving = false
                            const go = () => {
                              if (!leaving) {
                                leaving = true
                                location.assign(link.href)
                              }
                            }
                            if (
                              sweepPage({
                                ...sweepFrom(link, 'center'),
                                work: Promise.resolve(),
                                change: go,
                              })
                            ) {
                              e.preventDefault()
                              setTimeout(go, 3000)
                            }
                          }}
                        >
                          <img src={'./' + item.imageUrl} alt="" />
                          <span>
                            {item.date.replaceAll('-', '.')} <ArrowUpRight size={17} />
                          </span>
                          <b>{item.title}</b>
                          <small>{item.description}</small>
                        </a>
                      ))}
                  </GlassAccordionContent>
                </GlassAccordionItem>
              ))}
            </GlassAccordionList>
            <GlassAccordionClose aria-label="收起年份" />
          </GlassAccordion>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  )
}
