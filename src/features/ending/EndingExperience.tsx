import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { PadHost } from '../gamepad/PadHost'
import { restartSimulation } from '../simulation/resume'
import { stopStartupSound } from '../shell/core/sound'
import { BrandSignature } from './BrandSignature'
import { AUTHOR, BRAND, FADE, HOLD, LINE, scenes } from './credits'
import './ending.css'

const last = scenes.length - 1

/* The end of the whole simulation, apart from every shell. Nothing is erased
   until the last button is pressed. */
export function EndingExperience() {
  const { t } = useTranslation('ending')
  const { reducedMotion } = useSystemEnvironment()
  const [at, setAt] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [awake, setAwake] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const scene = scenes[at]

  const pages = scene.groups.map(group => t(`groups.${group}`, { returnObjects: true }) as string[])
  const lines = pages.reduce((sum, page) => sum + page.length, 0)
  const duration = at ? lines * LINE + HOLD : BRAND

  useEffect(stopStartupSound, [])

  useEffect(() => {
    if (at === last) return
    const timers = [
      window.setTimeout(() => setLeaving(true), duration),
      window.setTimeout(() => { setAt(at + 1); setLeaving(false) }, duration + FADE),
    ]
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [at, duration])

  // The way to the end only shows itself to whoever moves.
  useEffect(() => {
    let timer = 0
    function wake() {
      window.clearTimeout(timer)
      setAwake(true)
      timer = window.setTimeout(() => setAwake(false), 2600)
    }
    const events = ['pointermove', 'pointerdown', 'keydown'] as const
    events.forEach(event => window.addEventListener(event, wake))
    return () => { window.clearTimeout(timer); events.forEach(event => window.removeEventListener(event, wake)) }
  }, [])

  // It arrives after the last line, and the focus with it.
  useEffect(() => {
    if (at !== last) return
    const timer = window.setTimeout(() => button.current?.focus(), lines * LINE + 600)
    return () => window.clearTimeout(timer)
  }, [at, lines])

  const starts = pages.map((_, index) => pages.slice(0, index).reduce((sum, page) => sum + page.length, 0))
  return <main className="wcos-ending" data-scene={scene.id} data-leaving={leaving} data-reduced={reducedMotion} data-awake={awake}>
    <PadHost />
    <section key={scene.id} role="status">
      {scene.id === 'brand' && <BrandSignature still={reducedMotion} />}
      {scene.year && <small>{t(`years.${scene.year}`)}</small>}
      {pages.map((page, index) => <div key={scene.groups[index]} data-group={scene.groups[index]}>
        {page.map((line, position) => <p key={line} style={{ animationDelay: `${at ? (starts[index] + position) * LINE : AUTHOR}ms` }}>{line}</p>)}
      </div>)}
    </section>
    {at === last
      ? <footer style={{ animationDelay: `${lines * LINE + 400}ms` }}>
          <button ref={button} type="button" data-primary onClick={restartSimulation}>{t('restart')}</button>
          <p>{t('restartBody')}</p>
        </footer>
      : <button type="button" className="wcos-ending-skip" onClick={() => { setLeaving(false); setAt(last) }}>{t('skip')}</button>}
  </main>
}
