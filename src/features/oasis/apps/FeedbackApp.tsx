import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy20Regular, Open20Regular } from '@fluentui/react-icons'

import { useOasisStore } from '../core/oasis.store'
import { headsetReport } from '../xr/session'

const ISSUES = 'https://github.com/Rayden-Berzerk409/Windows-Core-OS-The-Reborn-Refresh/issues/new'
const kinds = ['headset', 'problem', 'idea'] as const

/* Prepares an issue for the project. The visitor reads it and sends it. */
export function FeedbackApp() {
  const { t } = useTranslation('oasis')
  const [kind, setKind] = useState<typeof kinds[number]>('headset')
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const { tell } = useOasisStore.getState()
  const body = `${details.trim()}\n\n---\n${headsetReport()}`
  const address = `${ISSUES}?${new URLSearchParams({ title: `[Oasis] ${title.trim()}`, body }).toString()}`
  return <form className="oa-page oa-form" onSubmit={event => { event.preventDefault(); window.open(address, '_blank', 'noopener,noreferrer') }}>
    <p className="oa-lead">{t('feedback.intro')}</p>
    <div className="oa-choices" role="radiogroup" aria-label={t('feedback.kind')}>{kinds.map(id => <button key={id} type="button" role="radio" aria-checked={kind === id} onClick={() => setKind(id)}>{t(`feedback.kinds.${id}`)}</button>)}</div>
    <label>{t('feedback.title')}<input value={title} maxLength={100} placeholder={t(`feedback.example.${kind}`)} onChange={event => setTitle(event.target.value)} /></label>
    <label>{t('feedback.details')}<textarea rows={4} value={details} maxLength={1500} onChange={event => setDetails(event.target.value)} /></label>
    <details><summary>{t('feedback.report')}</summary><pre>{headsetReport()}</pre></details>
    <p className="oa-actions"><button type="submit" data-primary disabled={!title.trim()}><Open20Regular />{t('feedback.open')}</button>
      <button type="button" onClick={() => { void navigator.clipboard?.writeText(`${title}\n\n${body}`).then(() => tell('feedback.copied')) }}><Copy20Regular />{t('feedback.copy')}</button></p>
    <small>{t('feedback.notice')}</small>
  </form>
}
