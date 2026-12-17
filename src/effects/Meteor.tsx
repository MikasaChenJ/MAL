import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { GlassButton } from '../components/liquid-glass'

// After its flight the star pauses within reach. The dock is always available.
export function Meteor({ onWish }: { onWish: () => void }) {
  const [trail, setTrail] = useState<number | null>(null)
  useEffect(() => {
    let id: number
    function next() {
      setTrail(Math.random() * 32 + 21)
      id = window.setTimeout(() => {
        setTrail(null)
        id = window.setTimeout(next, 12000 + Math.random() * 16000)
      }, 9000)
    }
    function restart() {
      clearTimeout(id)
      setTrail(null)
      if (!document.hidden) id = window.setTimeout(next, 2000)
    }
    restart()
    document.addEventListener('visibilitychange', restart)
    return () => {
      clearTimeout(id)
      document.removeEventListener('visibilitychange', restart)
    }
  }, [])
  if (trail === null) return null
  return (
    <div className="meteor-field">
      <div className="meteor" style={{ left: trail + '%' }}>
        <GlassButton
          className="shooting-star"
          tint={0.2}
          aria-label="接住流星许愿"
          tabIndex={-1}
          onClick={onWish}
        >
          <Star fill="currentColor" />
        </GlassButton>
      </div>
    </div>
  )
}
