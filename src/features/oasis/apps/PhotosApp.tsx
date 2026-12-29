import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDownload20Regular, ArrowLeft20Regular, Camera20Regular, Delete20Regular, Play24Filled } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { placeIds, placePicture } from '../core/oasis.assets'
import { useOasisStore } from '../core/oasis.store'
import { takePhoto } from '../xr/capture'

export function PhotosApp() {
  const { t } = useTranslation(['oasis', 'desktop'])
  const captures = useOasisStore(state => state.captures)
  const region = useSystemStore(state => state.preferences.regionalFormat)
  const [shown, setShown] = useState<number | string | null>(null)
  const { discard, tell } = useOasisStore.getState()
  const place = placeIds.find(id => id === shown), capture = captures.find(item => item.id === shown)
  const title = (at: number) => new Intl.DateTimeFormat(region, { dateStyle: 'medium', timeStyle: 'short' }).format(at)

  if (place || capture) return <div className="oa-page oa-viewer">
    <p className="oa-actions"><button type="button" onClick={() => setShown(null)}><ArrowLeft20Regular />{t('desktop:window.back')}</button><strong>{capture ? title(capture.at) : t(`places.${place ?? 'loft'}`)}</strong>
      {capture && <><a href={capture.url} download={`Oasis ${capture.id}.${capture.kind === 'photo' ? 'jpg' : 'webm'}`}><ArrowDownload20Regular />{t('photos.download')}</a>
        <button type="button" onClick={() => { discard(capture.id); setShown(null) }}><Delete20Regular />{t('photos.delete')}</button></>}</p>
    {capture?.kind === 'video' ? <video src={capture.url} title={title(capture.at)} controls autoPlay loop /> : <img src={capture?.url ?? placePicture(place ?? 'loft', '-small')} alt="" draggable={false} data-wide={!!place} />}
  </div>
  return <div className="oa-page">
    <p className="oa-actions"><button type="button" data-primary onClick={() => { void takePhoto().then(done => { if (!done) tell('photos.failed') }) }}><Camera20Regular />{t('start.photo')}</button></p>
    <h2>{t('photos.captures')}</h2>
    {captures.length ? <div className="oa-photos">{captures.map(item => <button key={item.id} type="button" aria-label={title(item.at)} onClick={() => setShown(item.id)}>
      {item.kind === 'photo' ? <img src={item.url} alt="" draggable={false} /> : <><video src={item.url} title={title(item.at)} muted /><Play24Filled /></>}</button>)}</div> : <p>{t('photos.empty')}</p>}
    <h2>{t('photos.places')}</h2>
    <div className="oa-photos">{placeIds.map(id => <button key={id} type="button" aria-label={t(`places.${id}`)} onClick={() => setShown(id)}><img src={placePicture(id, '-thumbnail')} alt="" draggable={false} /></button>)}</div>
  </div>
}
