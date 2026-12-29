import { useTranslation } from 'react-i18next'

import { arubaIcon } from '../core/aruba.assets'
import { useArubaStore } from '../core/aruba.store'
import { Frame } from '../desktop/Frame'

const items = ['onenote', 'calculator', 'clock', 'camera', 'photos', 'maps', 'weather', 'notes'] as const

/* Only a demonstration: nothing is downloaded and the apps do not open. */
export function StoreApp() {
  const { t } = useTranslation(['aruba', 'desktop'])
  const installs = useArubaStore(state => state.installs)
  return <Frame app="store">
    <div className="aruba-store">
      <section><div><small>{t('store.demo')}</small><h1>{t('store.title')}</h1><p>{t('store.body')}</p></div>
        <img src={arubaIcon('whiteboard')} alt="" /><img src={arubaIcon('teams')} alt="" /><img src={arubaIcon('powerbi')} alt="" /></section>
      <h2>{t('store.room')}</h2>
      <div>{items.map(id => {
        const status = installs[id]
        return <article key={id}><img src={arubaIcon(id)} alt="" />
          <span><strong>{id === 'onenote' ? 'OneNote' : t(`desktop:apps.${id}`)}</strong>{t(`store.items.${id}`)}</span>
          <button type="button" disabled={!!status} onClick={() => useArubaStore.getState().install(id)}>{t(`store.${status ?? 'get'}`)}</button></article>
      })}</div>
      <p>{t('store.note')}</p>
    </div>
  </Frame>
}
