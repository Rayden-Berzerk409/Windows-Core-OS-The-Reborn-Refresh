import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight20Regular, CheckmarkCircle20Filled, Circle20Regular } from '@fluentui/react-icons'

import { hologramPicture, placeLight } from '../core/oasis.assets'
import { guideParts, useOasisStore } from '../core/oasis.store'
import { placeGuidePart } from '../world/holograms'
import { anglesOf } from '../world/math'
import { stage } from '../world/stage'

/* A guide of Dynamics 365: the machine is taken apart over the table and each
   part tells where it goes. */
export function GuidesApp() {
  const { t } = useTranslation('oasis')
  const guide = useOasisStore(state => state.guide)
  const space = useOasisStore(state => state.space)
  const { set, move } = useOasisStore.getState()
  const [now, setNow] = useState(() => Date.now())
  const complete = (guide?.placed ?? 0) >= guideParts.length

  useEffect(() => {
    if (!guide || complete) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [complete, guide])

  function begin() {
    const table = anglesOf(placeLight[useOasisStore.getState().space].table)
    set({ guide: { placed: 0, startedAt: Date.now() } })
    setNow(Date.now())
    // The window leaves the table free: at its side, or above it on a tall screen.
    const tall = stage.near < 1
    move('guides', tall ? { yaw: table.yaw, pitch: .2, follow: false, size: .72 } : { yaw: table.yaw - .62, pitch: table.pitch * .55 + .07, follow: false, size: .8 })
    stage.look(table.yaw - (tall ? 0 : .22), tall ? -.02 : table.pitch * .55)
  }
  if (!guide) return <div className="oa-page oa-cover">
    <img src={hologramPicture('turbo')} alt="" draggable={false} />
    <h2>{t('guides.title')}</h2><p>{t('guides.intro')}</p>
    <p className="oa-actions"><button type="button" data-primary onClick={begin}>{t('guides.begin')}</button>
      {space !== 'workshop' && <button type="button" onClick={() => { set({ space: 'workshop' }); begin() }}>{t('guides.workshop')}</button>}</p>
  </div>

  const seconds = Math.max(0, Math.round((now - guide.startedAt) / 1000)), current = guideParts[guide.placed]
  return <div className="oa-page oa-guide">
    <div className="oa-progress" role="progressbar" aria-valuemin={0} aria-valuemax={guideParts.length} aria-valuenow={guide.placed}><i style={{ width: `${guide.placed / guideParts.length * 100}%` }} /></div>
    <div aria-live="polite"><small>{complete ? t('guides.finished') : t('guides.step', { step: guide.placed + 1, total: guideParts.length })} · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</small>
      <h2>{complete ? t('guides.running') : t(`guides.parts.${current}.title`)}</h2>
      <p>{complete ? t('guides.runningBody') : t(`guides.parts.${current}.body`)}</p></div>
    <p className="oa-actions">{complete ? <button type="button" data-primary onClick={begin}>{t('guides.again')}</button>
      : <button type="button" data-primary onClick={placeGuidePart}>{t('guides.place')}<ArrowRight20Regular /></button>}
      <button type="button" onClick={() => set({ guide: null })}>{t('guides.end')}</button></p>
    <ol>{guideParts.map((id, i) => <li key={id} data-state={i < guide.placed ? 'done' : i === guide.placed ? 'current' : 'waiting'}>
      {i < guide.placed ? <CheckmarkCircle20Filled /> : <Circle20Regular />}{t(`guides.parts.${id}.title`)}</li>)}</ol>
  </div>
}
