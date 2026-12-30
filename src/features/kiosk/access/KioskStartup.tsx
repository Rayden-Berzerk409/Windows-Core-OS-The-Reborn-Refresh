import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../core/state/system.store'
import { OOBEProgressRing } from '../../oobe/components/OOBEProgressRing'
import { playStartupSound } from '../../shell/core/sound'
import { kioskStartupSound } from '../core/kiosk.assets'
import { finishUpdates, useKioskStore } from '../core/kiosk.store'
import { BoardArt } from '../home/BoardArt'

/* The board over its circle, as in Windows 10 IoT Core. The updates that were
   waiting for the restart are applied here. */
export function KioskStartup({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useTranslation('kiosk')
  const express = useSystemStore(state => state.preferences.experienceMode === 'express')
  const [updating] = useState(() => useKioskStore.getState().update.stage === 'restart')
  const [progress, setProgress] = useState(0)
  const duration = updating ? (express ? 5200 : 12_000) : reducedMotion ? 1600 : express ? 3000 : 5600

  // It goes on over the lock screen, as the light of the board.
  useEffect(() => { playStartupSound(kioskStartupSound) }, [])

  useEffect(() => {
    const start = performance.now()
    const timer = window.setInterval(() => {
      const value = Math.min(1, (performance.now() - start) / duration)
      setProgress(value)
      if (value < 1) return
      window.clearInterval(timer)
      finishUpdates()
      useSystemStore.getState().finishShellStartup()
    }, 100)
    return () => window.clearInterval(timer)
  }, [duration])

  return (
    <div className="ki-startup" role="status" aria-label={t('access.starting')} data-leaving={duration * (1 - progress) < 700}>
      <BoardArt live={false} />
      <OOBEProgressRing size={48} label={t('access.starting')} />
      <p>{updating ? t('access.updating', { percent: Math.floor(progress * 100) }) : t('access.starting')}</p>
      {updating && <p>{t('access.keepOn')}</p>}
    </div>
  )
}
