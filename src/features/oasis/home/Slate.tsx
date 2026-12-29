import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Dismiss20Regular, Pin20Regular, PinOff20Regular } from '@fluentui/react-icons'

import { oasisIcon } from '../core/oasis.assets'
import { useOasisStore, type Slate as SlateData } from '../core/oasis.store'
import { play } from '../core/sounds'
import { useAnchor } from '../world/anchors'
import { anglesOf, clamp, turn } from '../world/math'
import { stage, towards } from '../world/stage'

/* A window of the world. It is carried by its bar and grows from its corner. */
export function Slate({ slate, front, tabs, children }: { slate: SlateData; front: boolean; tabs?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation(['oasis', 'desktop'])
  const { app } = slate
  const { move, close, raise } = useOasisStore.getState()
  const live = useRef({ yaw: slate.yaw, pitch: slate.pitch, distance: slate.distance, size: slate.size, near: 0, offset: 0, lower: 0 })
  const held = useRef(false)
  const name = t(`apps.${app}`)

  const element = useAnchor<HTMLElement>(`slate-${app}`, delta => {
    const at = live.current, k = 1 - Math.exp(-delta * 9)
    if (slate.follow && !held.current) {
      at.yaw += turn(at.yaw, stage.yaw + at.offset) * (1 - Math.exp(-delta * 4))
      at.pitch += (clamp(stage.pitch + at.lower, -1.1, 1.1) - at.pitch) * (1 - Math.exp(-delta * 4))
    }
    // The one in use comes a little closer.
    at.near += ((front ? 1 : 0) - at.near) * k
    return towards(at.yaw, at.pitch, at.distance * (1.07 - at.near * .07), at.size)
  })

  useEffect(() => { play('open', stage.frontOf(1)); return () => play('close') }, [])

  // An app may move its own window.
  useEffect(() => {
    if (held.current) return
    Object.assign(live.current, { yaw: slate.yaw, pitch: slate.pitch, distance: slate.distance, size: slate.size })
  }, [slate.distance, slate.pitch, slate.size, slate.yaw])

  const commit = () => { held.current = false; const { yaw, pitch, distance, size } = live.current; move(app, { yaw, pitch, distance, size }) }
  function carry(event: PointerEvent<HTMLElement>) {
    raise(app)
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest('button, input, [role="tab"]'))) return
    event.preventDefault()
    const at = live.current, from = anglesOf(stage.ray.direction), yaw = turn(from.yaw, at.yaw), pitch = at.pitch - from.pitch
    held.current = true
    stage.grab(ray => {
      const to = anglesOf(ray.direction)
      at.yaw = to.yaw + yaw
      at.pitch = clamp(to.pitch + pitch, -1.1, 1.1)
      at.offset = turn(stage.yaw, at.yaw)
      at.lower = at.pitch - stage.pitch
    }, commit)
  }
  function grow(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0) return
    event.preventDefault()
    raise(app)
    const at = live.current, reach = () => {
      const to = anglesOf(stage.ray.direction)
      return Math.max(.05, Math.hypot(turn(at.yaw, to.yaw), to.pitch - at.pitch))
    }
    const first = reach(), size = at.size
    held.current = true
    stage.grab(() => { at.size = clamp(size * reach() / first, .5, 1.9) }, commit)
  }
  function follow() {
    const at = live.current
    at.offset = turn(stage.yaw, at.yaw)
    at.lower = at.pitch - stage.pitch
    // Behind the visitor it would never be seen.
    if (Math.abs(at.offset) > .6) { at.offset = 0; at.lower = 0 }
    move(app, { follow: !slate.follow })
    play('tap')
  }

  return (
    <section ref={element} className="oa-panel oa-slate" data-app={app} data-front={front} role="dialog" aria-label={name}
      style={{ zIndex: slate.order }} onPointerDownCapture={() => raise(app)}>
      <header onPointerDown={carry} onWheel={event => { live.current.distance = clamp(live.current.distance * Math.exp(event.deltaY / 1400), .9, 3.4); commit() }}>
        {tabs ?? <><img src={oasisIcon(app)} alt="" draggable={false} /><h1>{name}</h1></>}
        <i />
        <button type="button" aria-pressed={slate.follow} aria-label={t('slate.follow')} title={t('slate.follow')} onClick={follow}>
          {slate.follow ? <PinOff20Regular /> : <Pin20Regular />}</button>
        <button type="button" data-close aria-label={t('desktop:window.close')} title={t('desktop:window.close')} onClick={() => close(app)}><Dismiss20Regular /></button>
      </header>
      <div className="oa-content">{children}</div>
      <span className="oa-grip" role="presentation" onPointerDown={grow} />
    </section>
  )
}
