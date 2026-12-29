import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { setupAssets } from '../../../assets/setup.assets'
import { useSystemStore } from '../../../core/state/system.store'
import { OOBEProgressBar } from '../../oobe/components/OOBEProgressBar'
import { Backdrop } from './Backdrop'

/* The logo appears alone and the wave opens from behind it. */
export function ArubaStartup({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useTranslation('aruba')
  const express = useSystemStore(state => state.preferences.experienceMode === 'express')
  const duration = reducedMotion ? 1600 : express ? 3200 : 6400

  useEffect(() => {
    const timer = window.setTimeout(() => useSystemStore.getState().finishShellStartup(), duration)
    return () => window.clearTimeout(timer)
  }, [duration])

  return (
    <div className="aruba-startup" style={{ '--duration': `${duration}ms` } as React.CSSProperties}>
      <Backdrop />
      <div>
        <img src={setupAssets.branding.symbolWhite} alt="" />
        <p role="status">{t('startup')}</p>
        <OOBEProgressBar label={t('startup')} thickness={3} duration={1.8} />
      </div>
    </div>
  )
}
