
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../core/state/system.store'
import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'

import { WindowsLoadingRing } from '../boot/components/WindowsLoadingRing'

import '../boot/BootExperience.css'
import '../boot/PostInstallationExperience.css'
import './RestartTransition.css'

/* "Just a moment" before restarts requested by the OOBE itself. */
const HANDOVER_MS = { authentic: 12000, express: 4000 } as const
const BLACKOUT_MS = { authentic: 3000, express: 1500 } as const

export function RestartTransition() {
  const mode = useSystemStore(
    state => state.restartMode,
  )

  const session = useSystemStore(
    state => state.bootSession,
  )

  const { reducedMotion } = useSystemEnvironment()
  const { t } = useTranslation('setup')

  const restartReason =
    session?.context === 'oobe-restart'
      ? session.restartReason
      : undefined

  const announcedRestart =
    restartReason !== undefined

  const [handoverCompleted, setHandoverCompleted] =
    useState(false)

  const showHandover =
    announcedRestart && !handoverCompleted

  useEffect(() => {
    if (!session || mode === null) {
      return
    }

    function isCurrentRestart() {
      const state = useSystemStore.getState()

      return (
        state.phase === 'restart' &&
        state.bootSession === session &&
        state.restartMode === mode
      )
    }

    function beginBoot() {
      if (isCurrentRestart()) {
        useSystemStore.getState().beginInstalledBoot()
      }
    }

    if (announcedRestart) {
      if (!handoverCompleted) {
        const handoverTimer = window.setTimeout(() => {
          if (isCurrentRestart()) {
            setHandoverCompleted(true)
          }
        }, HANDOVER_MS[mode])

        return () => {
          window.clearTimeout(handoverTimer)
        }
      }

      const blackoutTimer = window.setTimeout(
        beginBoot,
        BLACKOUT_MS[mode],
      )

      return () => {
        window.clearTimeout(blackoutTimer)
      }
    }

    const timer = window.setTimeout(
      beginBoot,
      500 + (mode === 'express' ? 500 : 2900),
    )

    return () => {
      window.clearTimeout(timer)
    }
  }, [
    mode,
    session,
    announcedRestart,
    handoverCompleted,
  ])

  if (showHandover) {
    return (
      <main
        className="wcos-restart-handover wcos-boot-surface wcos-post-installation"
        data-stage="handover"
        data-restart-reason={restartReason}
        data-reduced-motion={reducedMotion}
        aria-busy="true"
      >
        <WindowsLoadingRing
          reducedMotion={reducedMotion}
        />

        <p
          className="wcos-post-installation-status"
          role="status"
        >
          {t('postInstallation.moment')}
        </p>
      </main>
    )
  }

  return (
    <div
      className="wcos-restart-overlay"
      data-reduced-motion={reducedMotion}
      data-restart-reason={restartReason}
      aria-hidden="true"
    />
  )
}
