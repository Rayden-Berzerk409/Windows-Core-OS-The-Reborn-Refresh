import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../core/state/system.store'
import { play } from '../core/sounds'
import { useFollow } from '../world/anchors'
import { stage } from '../world/stage'
import { WindowsLogo } from '../home/WindowsLogo'

/* Windows Holographic: the logo floats in the dark and, from it, a mesh runs
   over the room until it is there. */
export function OasisStartup({ ready, reducedMotion }: { ready: boolean; reducedMotion: boolean }) {
  const { t } = useTranslation('oasis')
  const element = useFollow<HTMLDivElement>('startup', { distance: 1.9, slack: .2 })
  const express = useSystemStore(state => state.preferences.experienceMode === 'express')
  const logo = reducedMotion ? 900 : express ? 1500 : 3000, room = reducedMotion ? 300 : express ? 2300 : 3900

  // The jingle of Oasis is its own, made by the shell.
  useEffect(() => {
    const timer = window.setTimeout(() => play('world'))
    return () => window.clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (!ready) return
    stage.conceal()
    const timers = [
      window.setTimeout(() => stage.scan([0, 0, -1.9], true), logo),
      window.setTimeout(() => useSystemStore.getState().finishShellStartup(), logo + room),
    ]
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [logo, ready, room])

  return <div ref={element} className="oa-startup" role="status" aria-label={t('access.starting')} style={{ animationDuration: `${logo + 700}ms` }}><WindowsLogo /></div>
}
