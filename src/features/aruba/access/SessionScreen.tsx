import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Checkmark24Filled } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { OOBEProgressBar } from '../../oobe/components/OOBEProgressBar'
import { useArubaStore } from '../core/aruba.store'
import { Backdrop } from './Backdrop'

export function PreparingSession() {
  const { t } = useTranslation('aruba')
  const name = useSystemStore(state => state.userAccount?.displayName)
  const express = useSystemStore(state => state.preferences.experienceMode === 'express')
  const resumed = useArubaStore(state => state.active)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (useSystemStore.getState().finishShellWelcome()) useArubaStore.getState().enter(t('board.untitled'))
    }, resumed ? 300 : express ? 1300 : 3200)
    return () => window.clearTimeout(timer)
  }, [express, resumed, t])

  return <div className="aruba-session"><Backdrop blurred /><div>
    <h1>{t('session.hello', { name })}</h1>
    <OOBEProgressBar label={t('session.preparing')} thickness={4} duration={1.8} />
    <p role="status">{t('session.preparing')}</p>
  </div></div>
}

const steps = ['apps', 'documents', 'traces'] as const

/* Deletes what was done in the room; the account remains. */
export function CleaningSession() {
  const { t } = useTranslation('aruba')
  const express = useSystemStore(state => state.preferences.experienceMode === 'express')
  const [done, setDone] = useState(0)
  const pace = express ? 600 : 1300

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (done < steps.length) return setDone(done + 1)
      useSystemStore.getState().lockShell()
      useArubaStore.getState().endSession()
    }, pace)
    return () => window.clearTimeout(timer)
  }, [done, pace])

  return <div className="aruba-session"><Backdrop blurred /><div>
    <h1>{t(done < steps.length ? 'cleaning.title' : 'cleaning.done')}</h1>
    <ul>{steps.map((step, index) => <li key={step} data-done={done > index}>
      <i>{done > index && <Checkmark24Filled />}</i>{t(`cleaning.${step}`)}</li>)}</ul>
    <p role="status">{t('cleaning.account')}</p>
  </div></div>
}
