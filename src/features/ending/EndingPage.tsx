import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../core/state/system.store'
import { Card } from '../shell/apps/SettingsCard'
import './ending.css'

const FADE = 1400

/* Settings > End the experience, the same page in the five shells. */
export function EndingPage() {
  const { t } = useTranslation('ending')
  const [stage, setStage] = useState<'idle' | 'asking' | 'fading'>('idle')

  useEffect(() => {
    if (stage !== 'fading') return
    const timer = window.setTimeout(() => {
      if (!useSystemStore.getState().finishExperience()) setStage('idle')
    }, FADE)
    return () => window.clearTimeout(timer)
  }, [stage])

  return <div className="rc-settings">
    <p>{t('page.intro')}</p>
    <Card title={t('page.credits')} body={t('page.creditsBody')} />
    <Card title={t('page.reload')} body={t('page.reloadBody')} />
    <Card title={t('page.title')} body={t('page.finishBody')}><button type="button" onClick={() => setStage('asking')}>{t('page.finish')}</button></Card>
    {stage !== 'idle' && <div className="rc-page-ask" role="alertdialog" aria-label={t('page.title')}>
      <p>{t('page.ask')}</p>
      <button type="button" autoFocus onClick={() => setStage('idle')}>{t('page.cancel')}</button>
      <button type="button" data-primary onClick={() => setStage('fading')}>{t('page.yes')}</button></div>}
    {stage === 'fading' && createPortal(<div className="wcos-ending-fade" style={{ animationDuration: `${FADE}ms` }} />, document.body)}
  </div>
}
