import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../core/state/system.store'
import { useOasisStore } from '../core/oasis.store'
import { openApp } from '../core/open'

const letters = ['welcome', 'guide', 'headsets'] as const

/* Letters of the virtual headset. None of them comes from a real account. */
export function MailApp() {
  const { t } = useTranslation('oasis')
  const [shown, setShown] = useState<typeof letters[number]>('welcome')
  const read = useOasisStore(state => state.readMail)
  const name = useSystemStore(state => state.userAccount?.displayName)
  const { read: mark } = useOasisStore.getState()
  return <div className="oa-split">
    <nav aria-label={t('mail.inbox')}><h2>{t('mail.inbox')}</h2>{letters.map(id => <button key={id} type="button" aria-current={shown === id ? 'true' : undefined} data-unread={!read.includes(id)} onClick={() => { setShown(id); mark(id) }}>
      <strong>{t(`mail.${id}.from`)}</strong><span>{t(`mail.${id}.subject`)}</span></button>)}</nav>
    <article key={shown}><h2>{t(`mail.${shown}.subject`)}</h2><small>{t(`mail.${shown}.from`)}</small>
      <p>{t(`mail.${shown}.body`, { name })}</p>
      <p className="oa-actions"><button type="button" data-primary onClick={() => openApp(shown === 'welcome' ? 'tips' : shown === 'guide' ? 'guides' : 'feedback')}>{t(`mail.${shown}.action`)}</button></p>
      <small>{t('mail.notice')}</small></article>
  </div>
}
