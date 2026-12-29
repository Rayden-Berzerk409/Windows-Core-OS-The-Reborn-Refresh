import { useTranslation } from 'react-i18next'
import { Delete20Regular } from '@fluentui/react-icons'

import { hologramPicture } from '../core/oasis.assets'
import { MAX_HOLOGRAMS, useOasisStore } from '../core/oasis.store'
import { summon } from '../world/holograms'
import { hologramIds } from '../world/models'
import { anglesOf } from '../world/math'
import { stage } from '../world/stage'

export function HologramsApp() {
  const { t } = useTranslation('oasis')
  const placed = useOasisStore(state => state.holograms)
  const { set, removeHologram } = useOasisStore.getState()
  return <div className="oa-page">
    <p className="oa-lead">{t('holograms.intro')}</p>
    <div className="oa-gallery">{hologramIds.map(id => <button key={id} type="button" disabled={placed.length >= MAX_HOLOGRAMS} onClick={() => summon(id)}>
      <img src={hologramPicture(id)} alt="" draggable={false} /><strong>{t(`holograms.names.${id}`)}</strong><small>{t(`holograms.about.${id}`)}</small></button>)}</div>
    {placed.length > 0 && <><h2>{t('holograms.placed', { count: placed.length })}</h2>
      <ul className="oa-list">{placed.map(item => <li key={item.id}>
        <button type="button" onClick={() => { const at = anglesOf(item.position); stage.look(at.yaw, at.pitch + .1); set({ selected: item.id }) }}>
          <img src={hologramPicture(item.model)} alt="" draggable={false} />{t(`holograms.names.${item.model}`)}</button>
        <button type="button" aria-label={t('holograms.remove')} title={t('holograms.remove')} onClick={() => removeHologram(item.id)}><Delete20Regular /></button></li>)}</ul></>}
  </div>
}
