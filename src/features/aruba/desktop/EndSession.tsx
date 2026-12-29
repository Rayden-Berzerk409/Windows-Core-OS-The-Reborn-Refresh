import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Checkmark20Filled, CloudArrowUp20Regular } from '@fluentui/react-icons'

import { useCloud } from '../core/aruba.hooks'
import { isUnsaved, useArubaStore } from '../core/aruba.store'

const RADIUS = 92
const LENGTH = 2 * Math.PI * RADIUS

/* The countdown of Windows 10 Team: without an answer, the session ends. */
export function EndSession({ seconds }: { seconds: number }) {
  const { t } = useTranslation('aruba')
  const documents = useArubaStore(state => state.documents)
  const { local, available } = useCloud()
  const { save, update } = useArubaStore.getState()
  const unsaved = documents.filter(isUnsaved)
  const total = Math.max(10, seconds > 10 ? 60 : 10)
  const left = Math.min(1, seconds / total)

  useEffect(() => {
    const timer = window.setTimeout(() => update({ ending: seconds > 1 ? seconds - 1 : 'cleaning' }), 1000)
    return () => window.clearTimeout(timer)
  }, [seconds, update])

  return <div className="aruba-smoke">
    <div className="aruba-dialog" data-kind="end" role="alertdialog" aria-label={t('end.title')}
      onKeyDown={event => { if (event.key === 'Escape') update({ ending: null }) }}>
      <div><h2>{t('end.title')}</h2><p>{t('end.body')}</p>
        <svg viewBox="0 0 220 220" role="timer" aria-label={t('end.seconds', { count: seconds })}>
          <circle cx="110" cy="110" r={RADIUS} />
          <circle cx="110" cy="110" r={RADIUS} data-left strokeDasharray={LENGTH} strokeDashoffset={LENGTH * (1 - left)} transform="rotate(-90 110 110)" />
          <text x="110" y="132" textAnchor="middle">{seconds}</text>
        </svg>
        {unsaved.length > 0 && <div className="aruba-end-files">
          <span>{t(local ? 'end.unsavedLocal' : 'end.unsaved', { count: unsaved.length })}</span>
          {available && <button type="button" onClick={() => { save(unsaved.map(item => item.id)); update({ ending: 10 }) }}><CloudArrowUp20Regular />{t('files.save')}</button>}
        </div>}
        {!unsaved.length && documents.length > 0 && <div className="aruba-end-files"><span><Checkmark20Filled />{t('end.saved')}</span></div>}
      </div>
      <footer>
        <button type="button" onClick={() => update({ ending: 'cleaning' })}>{t('end.yes')}</button>
        <button type="button" data-primary autoFocus onClick={() => update({ ending: null })}>{t('end.cancel')}</button>
      </footer>
    </div>
  </div>
}
