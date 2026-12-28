import { useEffect, useState, type CSSProperties } from 'react'

import { useSystemStore } from '../../../core/state/system.store'
import { WindowsLoadingRing } from '../../boot/components/WindowsLoadingRing'
import { Wallpaper } from './Wallpaper'

/* Slides 74, 77, 78 and 88, in milliseconds: the screen stays black, the text
   fades in alone and, once it is complete, the ring and the blurred wallpaper
   start together. */
const timings = {
  authentic: { black: 1000, text: 4000, wallpaper: 6000, total: 22000 },
  express: { black: 600, text: 2000, wallpaper: 3000, total: 8600 },
} as const

const DISSOLVE = 2000
const FADE_OUT = 500

/* With onReveal the screen dissolves over what comes next; otherwise it ends
   in black, as when the computer turns off. */
export function TransitionScreen({ text, reducedMotion, onReveal, onFinish }: {
  text: string
  reducedMotion: boolean
  onReveal?: () => void
  onFinish: () => void
}) {
  const mode = useSystemStore(state => state.preferences.experienceMode === 'express' ? 'express' : 'authentic')
  const [ring, setRing] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const { black, text: textIn, wallpaper, total } = timings[mode]
  const ringAt = black + textIn
  const exit = onReveal ? DISSOLVE : FADE_OUT

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setRing(true), ringAt),
      window.setTimeout(() => {
        setLeaving(true)
        onReveal?.()
      }, total),
      window.setTimeout(onFinish, total + exit),
    ]
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [exit, onFinish, onReveal, ringAt, total])

  return (
    <div className="x10-transition" data-leaving={leaving} data-reveals={!!onReveal} style={{
      '--black': `${black}ms`, '--text-in': `${textIn}ms`, '--ring-at': `${ringAt}ms`,
      '--wallpaper-in': `${wallpaper}ms`, '--exit': `${exit}ms`,
    } as CSSProperties}>
      <div className="x10-transition-content">
        <div className="x10-transition-background"><Wallpaper blurred /></div>
        <p role="status">{text}</p>
        {ring && <WindowsLoadingRing reducedMotion={reducedMotion} />}
      </div>
    </div>
  )
}
