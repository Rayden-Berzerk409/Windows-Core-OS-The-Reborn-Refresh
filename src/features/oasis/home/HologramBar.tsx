import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRotateClockwise24Regular, ArrowRotateCounterclockwise24Regular, Checkmark24Regular, Delete24Regular, ZoomIn24Regular, ZoomOut24Regular } from '@fluentui/react-icons'

import { useOasisStore } from '../core/oasis.store'
import { play } from '../core/sounds'
import { useAnchor } from '../world/anchors'
import { add, anglesOf, length, scale } from '../world/math'
import { modelOf } from '../world/models'
import { PIXEL } from '../world/stage'

/* The orders of the chosen hologram, under it. */
export function HologramBar({ id }: { id: number }) {
  const { t } = useTranslation('oasis')
  const { set, changeHologram, removeHologram } = useOasisStore.getState()
  const find = () => useOasisStore.getState().holograms.find(item => item.id === id)
  const model = useOasisStore(state => state.holograms.find(item => item.id === id)?.model)
  const element = useAnchor<HTMLDivElement>('hologram-bar', () => {
    const item = find()
    if (!item) return { position: [0, -9, 0], normal: [0, 0, 1], pixel: PIXEL }
    const { high, size } = modelOf(item.model), top = add(item.position, [0, high[1] * size * item.size + .16, 0])
    const near = scale(top, Math.max(.4, 1 - .25 / length(top)))
    return { position: near, normal: scale(near, -1), pixel: PIXEL * length(near) / 1.6 }
  })

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (event.key === 'Delete') removeHologram(id)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [id, removeHologram])

  const change = (turned: number, grown: number) => () => {
    const item = find()
    if (!item) return
    changeHologram(id, { yaw: item.yaw + turned, size: Math.max(.3, Math.min(4, item.size * grown)) })
    play('tap', item.position)
  }
  const actions = [
    ['left', ArrowRotateCounterclockwise24Regular, change(-Math.PI / 8, 1)], ['right', ArrowRotateClockwise24Regular, change(Math.PI / 8, 1)],
    ['smaller', ZoomOut24Regular, change(0, 1 / 1.2)], ['larger', ZoomIn24Regular, change(0, 1.2)],
    ['remove', Delete24Regular, () => { const item = find(); play('close', item && anglesOf(item.position) ? item.position : undefined); removeHologram(id) }],
    ['done', Checkmark24Regular, () => set({ selected: null })],
  ] as const
  return <div ref={element} className="oa-panel oa-bar" role="toolbar" aria-label={model && t(`holograms.names.${model}`)}>
    {actions.map(([key, Icon, action]) => <button key={key} type="button" title={t(`holograms.${key}`)} aria-label={t(`holograms.${key}`)} onClick={action}><Icon /></button>)}
  </div>
}
