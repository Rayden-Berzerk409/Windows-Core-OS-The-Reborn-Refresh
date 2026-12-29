import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckmarkCircle20Filled, Circle20Regular } from '@fluentui/react-icons'

import { useSystemEnvironment } from '../../../../core/services/useSystemEnvironment'
import { hologramPicture, placeIds, placePicture } from '../../../oasis/core/oasis.assets'
import { useOasisSetup } from '../../../oasis/core/oasis.setup'
import { useOOBEStore } from '../../core/oobe.store'
import { AccountScreenLayout } from '../account/AccountScreenLayout'
import './oasis-setup.css'

/* ========================================
   WCOS OOBE Headset Steps
   The first start of HoloLens 2 inside the
   OOBE of Windows Core OS
   ======================================== */

function useSteps() {
  const { t } = useTranslation(['oasis', 'oobe'])
  const canGoBack = useOOBEStore(state => state.history.length > 0)
  const { next, back } = useOOBEStore.getState()
  return {
    t, leave: () => { next() },
    back: canGoBack ? { label: t('oobe:actions.back'), onClick: () => { back() } } : undefined,
  }
}

/* THE HEADSET ON THE HEAD */

const TIGHT = [44, 62] as const

export function HeadsetFitScreen() {
  const { t, leave, back } = useSteps()
  const fit = useOasisSetup(state => state.fit)
  const { choose } = useOasisSetup.getState()
  const off = fit < TIGHT[0] ? TIGHT[0] - fit : fit > TIGHT[1] ? fit - TIGHT[1] : 0
  const state = !off ? 'good' : fit < TIGHT[0] ? 'loose' : 'tight'
  // The visor hangs while it is loose and comes to its place.
  const drop = state === 'loose' ? off * .75 : 0, gap = state === 'tight' ? -off * .3 : off * .5

  return (
    <AccountScreenLayout
      visual={<div className="wcos-oobe-illustration wcos-headset-art" aria-hidden="true"><svg viewBox="40 34 320 300">
        <defs>
          <linearGradient id="oh-visor" x2="1" y2="1"><stop stopColor="#5ce2ff" /><stop offset=".5" stopColor="#5a7bff" /><stop offset="1" stopColor="#8a45e8" /></linearGradient>
          <linearGradient id="oh-band" x2="0" y2="1"><stop stopColor="#4a5072" /><stop offset="1" stopColor="#262a45" /></linearGradient></defs>
        <path d="M126 330c4-34 4-46-10-62-26-28-34-60-30-104C92 86 140 40 208 40c66 0 112 46 114 112 1 26-3 42 4 58l14 32c3 8-1 13-9 15l-13 3c3 14 1 38-14 45-13 6-32 3-50 2l-4 23z" fill="#cdd8f6" />
        <g className="wcos-headset-body" style={{ transform: `translateY(${drop}px) rotate(${drop * .14}deg)` }}>
          <path d="M310 142C290 84 236 62 176 72 118 82 80 112 74 158" fill="none" stroke="url(#oh-band)" strokeWidth="21" strokeLinecap="round" />
          <path d="M312 160c-60 24-160 30-236 6" fill="none" stroke="url(#oh-band)" strokeWidth="15" strokeLinecap="round" />
          <path d={`M${276 + gap * .5} 122c32-8 62 0 74 14 9 12 11 38 3 54-9 17-40 22-68 15-12-3-17-12-17-30 0-24-3-49 8-53z`} fill="url(#oh-visor)" opacity=".94" />
          <path d="M296 138c18-4 34-1 42 6" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="6" strokeLinecap="round" />
          <g transform="translate(72 162)"><g className="wcos-headset-dial" style={{ transform: `rotate(${fit * 5}deg)` }}><circle r="25" fill="#20243c" /><circle r="18" fill="#586089" />
            {Array.from({ length: 12 }, (_, i) => <rect key={i} x="-2" y="-25" width="4" height="8" rx="2" fill="#9aa6dc" transform={`rotate(${i * 30})`} />)}<circle cy="-9" r="4" fill="#6fe3ff" /></g></g>
        </g></svg>
        <div className="wcos-headset-view" data-state={state} style={{ '--gap': `${gap}px`, '--blur': `${off * .09}px` } as CSSProperties}><i /><i /><i /><i /><img src={hologramPicture('logo')} alt="" /></div></div>}
      actions={{ back, primary: { label: t('oobe:actions.next'), disabled: state !== 'good', onClick: leave } }}
    >
      <h1>{t('setup.fit.title')}</h1>
      <p>{t('setup.fit.body')}</p>
      <label className="wcos-headset-dial-field">{t('setup.fit.dial')}
        <input type="range" min={0} max={100} value={fit} aria-valuetext={t(`setup.fit.${state}`)} onChange={event => choose({ fit: Number(event.target.value) })} /></label>
      <p className="wcos-headset-result" data-state={state} role="status">{state === 'good' ? <CheckmarkCircle20Filled /> : <Circle20Regular />}{t(`setup.fit.${state}`)}</p>
    </AccountScreenLayout>
  )
}

/* THE EYES */

const points = [[50, 50], [14, 18], [86, 18], [86, 82], [14, 82], [50, 26]] as const

export function EyeCalibrationScreen() {
  const { t, leave, back } = useSteps()
  const calibrated = useOasisSetup(state => state.calibrated)
  const { choose } = useOasisSetup.getState()
  const [point, setPoint] = useState(calibrated ? points.length : 0)
  const [held, setHeld] = useState(false)
  const done = point >= points.length

  // The look has to rest on the point for a moment.
  useEffect(() => {
    if (!held || done) return
    const timer = window.setTimeout(() => {
      setHeld(false)
      setPoint(point + 1)
      if (point + 1 === points.length) choose({ calibrated: true })
    }, 720)
    return () => window.clearTimeout(timer)
  }, [choose, done, held, point])

  return (
    <AccountScreenLayout
      visual={<div className="wcos-oobe-illustration wcos-eyes" data-done={done}>
        {!done ? <button key={point} type="button" data-held={held} style={{ left: `${points[point][0]}%`, top: `${points[point][1]}%` }} aria-label={t('setup.eyes.point', { point: point + 1, total: points.length })}
          onPointerEnter={() => setHeld(true)} onPointerLeave={event => { if (event.pointerType === 'mouse') setHeld(false) }} onClick={() => setHeld(true)}><i /></button>
          : <div className="wcos-eyes-done" aria-hidden="true"><svg viewBox="0 0 240 130"><path d="M10 65C50 10 190 10 230 65 190 120 50 120 10 65z" fill="#fff" stroke="#7d8cff" strokeWidth="7" /><circle cx="120" cy="65" r="37" fill="#5b7cff" /><circle cx="120" cy="65" r="17" fill="#141a3c" /><circle cx="132" cy="53" r="7" fill="#fff" /></svg></div>}</div>}
      actions={{ back, secondary: done ? undefined : { label: t('setup.eyes.skip'), onClick: () => { choose({ calibrated: false }); leave() } }, primary: { label: t('oobe:actions.next'), disabled: !done, onClick: leave } }}
    >
      <h1>{t(done ? 'setup.eyes.done' : 'setup.eyes.title')}</h1>
      <p>{t('setup.eyes.body')}</p>
      <div className="wcos-eyes-steps" aria-hidden="true">{points.map((_, i) => <i key={i} data-done={i < point} />)}</div>
      <p role="status">{!done && t('setup.eyes.point', { point: point + 1, total: points.length })}</p>
      <p className="wcos-oobe-notice">{t('setup.eyes.privacy')}</p>
    </AccountScreenLayout>
  )
}

/* THE HANDS */

const gestures = ['touch', 'move', 'start'] as const

export function GesturesScreen() {
  const { t, leave, back } = useSteps()
  const [learned, setLearned] = useState<readonly string[]>([])
  const [away, setAway] = useState({ x: 0, y: 0 })
  const [pinched, setPinched] = useState(false)
  const from = useRef<{ x: number; y: number; ax: number; ay: number } | null>(null)
  const learn = (id: typeof gestures[number]) => setLearned(known => known.includes(id) ? known : [...known, id])
  const next = gestures.find(id => !learned.includes(id))

  function move(event: PointerEvent<HTMLButtonElement>) {
    if (!from.current) return
    const x = event.clientX - from.current.x, y = event.clientY - from.current.y
    setAway({ x: Math.max(-150, Math.min(150, from.current.ax + x)), y: Math.max(-70, Math.min(70, from.current.ay + y)) })
    if (Math.hypot(x, y) > 45) learn('move')
  }

  return (
    <AccountScreenLayout
      visual={<div className="wcos-oobe-illustration wcos-gestures" data-next={next ?? 'done'}>
        <button type="button" className="wcos-gestures-hologram" aria-label={t('setup.gestures.touch.title')} data-pinched={pinched} data-lively={learned.includes('touch')} style={{ translate: `${away.x}px ${away.y}px` }}
          onClick={() => learn('touch')}
          onKeyDown={event => { if (event.key.startsWith('Arrow')) { event.preventDefault(); setAway({ x: event.key === 'ArrowLeft' ? -90 : 90, y: 0 }); learn('move') } }}
          onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); from.current = { x: event.clientX, y: event.clientY, ax: away.x, ay: away.y }; setPinched(true) }}
          onPointerMove={move} onPointerUp={() => { from.current = null; setPinched(false) }} onPointerCancel={() => { from.current = null; setPinched(false) }}><img src={hologramPicture('robot')} alt="" draggable={false} /></button>
        <div className="wcos-gestures-wrist"><svg viewBox="0 0 330 120" aria-hidden="true"><path d="M0 34c70 2 120 4 172 2 34-22 60-30 82-26 12 2 10 13 0 16l-26 9c40 2 74 2 90 8 11 5 9 17-2 18l4 1c10 3 9 16-3 17 6 5 2 16-9 16-34 3-90 9-130 5C122 108 70 104 0 104z" fill="#f2c7a8" /><path d="M228 35c-12 4-22 8-28 16M316 61c-26 3-54 3-76 1M313 79c-24 3-48 4-70 2" fill="none" stroke="#d79c78" strokeWidth="4" strokeLinecap="round" /><path d="M0 26h64v88H0z" fill="#3d4bb4" /></svg>
          <button type="button" aria-label={t('setup.gestures.start.title')} onClick={() => learn('start')}><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M3 3h20v20H3zM25 3h20v20H25zM3 25h20v20H3zM25 25h20v20H25z" /></svg></button></div>
        {learned.includes('start') && <div className="wcos-gestures-start" aria-hidden="true"><i />{Array.from({ length: 9 }, (_, i) => <b key={i} />)}</div>}</div>}
      actions={{ back, primary: { label: t('oobe:actions.next'), onClick: leave } }}
    >
      <h1>{t(next ? 'setup.gestures.title' : 'setup.gestures.done')}</h1>
      <p>{t('setup.gestures.body')}</p>
      <ul className="wcos-gestures-list">{gestures.map(id => <li key={id} data-state={learned.includes(id) ? 'done' : id === next ? 'next' : 'later'}>
        {learned.includes(id) ? <CheckmarkCircle20Filled /> : <Circle20Regular />}<span><strong>{t(`setup.gestures.${id}.title`)}</strong>{t(`setup.gestures.${id}.body`)}</span></li>)}</ul>
    </AccountScreenLayout>
  )
}

/* THE SPACE */

/* Triangles that cover the picture of the place, from the center outwards. */
const mesh = (() => {
  const w = 13, h = 9, noise = (n: number) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s) }
  const at = (x: number, y: number) => [(x + (x % w ? noise(x + y * 31) - .5 : 0) * .7) / w * 480, (y + (y % h ? noise(x * 17 + y) - .5 : 0) * .7) / h * 330] as const
  return Array.from({ length: w * h }, (_, i) => {
    const x = i % w, y = Math.floor(i / w), a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1)
    return { path: `M${a}L${b}L${c}L${d}ZM${i % 2 ? `${a}L${c}` : `${b}L${d}`}`, delay: Math.hypot(x - 6, (y - 6) * 1.4) * 190 }
  })
})()

export function SpaceScanScreen() {
  const { t, leave, back } = useSteps()
  const place = useOasisSetup(state => state.place)
  const { choose } = useOasisSetup.getState()
  const { reducedMotion } = useSystemEnvironment()
  const [stage, setStage] = useState<'choose' | 'scanning' | 'done'>('choose')

  useEffect(() => {
    if (stage !== 'scanning') return
    const timer = window.setTimeout(() => setStage('done'), reducedMotion ? 900 : 3400)
    return () => window.clearTimeout(timer)
  }, [reducedMotion, stage])

  return (
    <AccountScreenLayout
      busy={stage === 'scanning'}
      visual={<div className="wcos-oobe-illustration wcos-space" data-stage={stage} aria-hidden="true"><img key={place} src={placePicture(place, '-thumbnail')} alt="" />
        {stage !== 'choose' && <svg viewBox="0 0 480 330" preserveAspectRatio="none">{mesh.map(({ path, delay }) => <path key={path} d={path} style={{ animationDelay: `${delay}ms` }} />)}</svg>}
        {stage === 'done' && <span><CheckmarkCircle20Filled /></span>}</div>}
      actions={{ back: stage === 'scanning' ? undefined : back, primary: stage === 'done' ? { label: t('oobe:actions.next'), onClick: leave } : { label: t('setup.scan.start'), disabled: stage === 'scanning', onClick: () => setStage('scanning') } }}
    >
      <h1>{t('setup.scan.title')}</h1>
      <p>{t('setup.scan.body')}</p>
      <div className="wcos-space-options" role="radiogroup" aria-label={t('setup.scan.title')}>{placeIds.map(id => <label key={id} data-selected={place === id}>
        <input type="radio" name="wcos-place" checked={place === id} disabled={stage === 'scanning'} onChange={() => { choose({ place: id }); setStage('choose') }} />
        <img src={placePicture(id, '-thumbnail')} alt="" /><strong>{t(`places.${id}`)}</strong></label>)}</div>
      <p className="wcos-headset-result" data-state={stage === 'done' ? 'good' : 'wait'} role="status">{stage === 'scanning' ? t('setup.scan.working') : stage === 'done' && <><CheckmarkCircle20Filled />{t('setup.scan.done')} · {t('setup.scan.surfaces')}</>}</p>
    </AccountScreenLayout>
  )
}
