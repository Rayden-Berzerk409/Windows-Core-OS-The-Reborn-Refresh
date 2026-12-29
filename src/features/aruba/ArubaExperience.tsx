import { useEffect, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'
import { useMShellUI } from '../mshell/mshell.ui'
import { useDesktopStore } from '../shell/core/desktop.store'
import { ArubaSignIn } from './access/ArubaSignIn'
import { ArubaStartup } from './access/ArubaStartup'
import { Backdrop } from './access/Backdrop'
import { GuestBoard } from './access/GuestBoard'
import { CleaningSession, PreparingSession } from './access/SessionScreen'
import { Welcome } from './access/Welcome'
import { useArubaStore } from './core/aruba.store'
import { ArubaDesktop } from './desktop/ArubaDesktop'
import './aruba.css'
import './apps/apps.css'

/* Aruba: the shell of interactive boards, heir of Windows 10 Team. */
export function ArubaExperience({ suspended }: { suspended: boolean }) {
  const { t } = useTranslation(['aruba', 'desktop'])
  const phase = useSystemStore(state => state.phase)
  const accent = useSystemStore(state => state.preferences.accentColor)
  const transparency = useSystemStore(state => state.preferences.transparency)
  const { reducedMotion } = useSystemEnvironment()
  const theme = useArubaStore(state => state.theme)
  const guest = useArubaStore(state => state.guest)
  const active = useArubaStore(state => state.active)
  const ending = useArubaStore(state => state.ending)
  const brightness = useDesktopStore(state => state.brightness)
  const covered = useMShellUI(state => state.view !== null)
  const shown = suspended ? null : phase
  const access = shown === 'lockscreen' || shown === 'signin'

  // Another shell may hand over an already authenticated desktop.
  useEffect(() => {
    if (shown === 'desktop' && !useArubaStore.getState().active) useArubaStore.getState().enter(t('board.untitled'))
  }, [shown, t])

  return (
    <main className="aruba" data-theme={theme} data-reduced={reducedMotion} data-transparency={transparency}
      style={{ '--accent': accent } as CSSProperties}>
      {/* The session stays alive while another shell is in use. */}
      {active && <div className="aruba-layer" hidden={shown !== 'desktop' || ending === 'cleaning'}><ArubaDesktop shown={shown === 'desktop'} /></div>}
      {shown === 'shell-startup' && <ArubaStartup reducedMotion={reducedMotion} />}
      {access && <div className="aruba-access" data-stage={guest && shown === 'lockscreen' ? 'guest' : shown} inert={covered}>
        <Backdrop /><div className="aruba-access-blur"><Backdrop blurred /></div>
        {shown === 'signin' ? <ArubaSignIn /> : guest ? <GuestBoard board={guest} /> : <Welcome />}
      </div>}
      {shown === 'shell-welcome' && <PreparingSession />}
      {shown === 'desktop' && ending === 'cleaning' && <CleaningSession />}
      {shown === 'shutdown' && <div className="aruba-off">
        <button type="button" onClick={() => useSystemStore.getState().powerShell('start')}>{t('desktop:power.on')}</button></div>}
      {!suspended && brightness < 100 && <div className="aruba-dim" style={{ opacity: (100 - brightness) / 130 }} />}
    </main>
  )
}
