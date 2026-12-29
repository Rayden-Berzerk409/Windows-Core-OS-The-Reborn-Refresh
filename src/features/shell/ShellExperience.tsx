import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'
import { AccessScreen } from './access/AccessScreen'
import { StartupScreen } from './access/StartupScreen'
import { TransitionScreen } from './access/TransitionScreen'
import { useDesktopStore } from './core/desktop.store'
import { playStartupSound, stopStartupSound } from './core/sound'
import { Desktop } from './desktop/Desktop'
import '../boot/BootExperience.css'
import './shell.css'
import './apps/apps.css'

/* The concept plays the sound three seconds after leaving the welcome. */
const SOUND_DELAY = 1000

export function ShellExperience({ suspended = false }: { suspended?: boolean }) {
  const { t } = useTranslation('desktop')
  const phase = useSystemStore(state => state.phase)
  const shell = useSystemStore(state => state.installedShellSession?.shell)
  const accent = useSystemStore(state => state.preferences.accentColor)
  const transparency = useSystemStore(state => state.preferences.transparency)
  const { finishShellWelcome, lockShell, powerShell } = useSystemStore.getState()
  const { reducedMotion } = useSystemEnvironment()
  const theme = useDesktopStore(state => state.theme)
  const brightness = useDesktopStore(state => state.brightness)
  const nightLight = useDesktopStore(state => state.toggles.nightLight)
  const leaving = useDesktopStore(state => state.leaving)
  const asleep = useDesktopStore(state => state.asleep)
  const signedIn = useDesktopStore(state => state.signedIn)

  /* The desktop only shows up when the welcome dissolves over it. */
  const [revealing, setRevealing] = useState(false)
  const reveal = useCallback(() => setRevealing(true), [])

  // Unlocking an open session goes straight back to it.
  useEffect(() => {
    if (!suspended && phase === 'shell-welcome' && signedIn) finishShellWelcome()
  }, [finishShellWelcome, phase, signedIn, suspended])

  const enter = useCallback(() => {
    setRevealing(false)
    finishShellWelcome()
    useDesktopStore.getState().update({ signedIn: true })
    window.setTimeout(() => {
      if (useSystemStore.getState().phase === 'desktop' && useSystemStore.getState().activeShell === 'windows-10x') playStartupSound()
    }, SOUND_DELAY)
  }, [finishShellWelcome])

  const leave = useCallback(() => {
    const desktop = useDesktopStore.getState()
    if (desktop.leaving === 'sleep') {
      lockShell()
      desktop.update({ leaving: null, asleep: true })
    } else if (desktop.leaving) {
      powerShell(desktop.leaving)
      desktop.endSession()
    }
  }, [lockShell, powerShell])

  useEffect(() => {
    if (leaving || suspended) stopStartupSound()
  }, [leaving, suspended])

  useEffect(() => {
    if (!asleep || suspended) return
    const wake = () => useDesktopStore.getState().update({ asleep: false })
    window.addEventListener('pointerup', wake)
    window.addEventListener('keyup', wake)
    return () => {
      window.removeEventListener('pointerup', wake)
      window.removeEventListener('keyup', wake)
    }
  }, [asleep, suspended])

  useEffect(() => stopStartupSound, [])

  if (!shell) return null

  const onDesktop = !suspended && phase === 'desktop'
  const welcoming = !suspended && phase === 'shell-welcome' && !signedIn
  return (
    <main className="x10-shell" data-theme={theme} data-reduced={reducedMotion}
      data-transparency={transparency} style={{ '--accent': accent } as CSSProperties}>
      {/* The session stays alive while the computer is locked. */}
      <div className="x10-layer" inert={!onDesktop} hidden={!onDesktop && !(!suspended && phase === 'shell-welcome' && (signedIn || revealing))}>
        <Desktop active={onDesktop} />
      </div>
      {!suspended && phase === 'shell-startup' && <StartupScreen reducedMotion={reducedMotion} />}
      {!suspended && (phase === 'lockscreen' || phase === 'signin' || (welcoming && !revealing)) &&
        <AccessScreen stage={phase === 'lockscreen' ? phase : 'signin'} leaving={welcoming} />}
      {welcoming && <TransitionScreen text={t('welcome')} reducedMotion={reducedMotion}
        onReveal={reveal} onFinish={enter} />}
      {!suspended && leaving && <TransitionScreen key={leaving} text={t(`power.${leaving}.progress`)}
        reducedMotion={reducedMotion} onFinish={leave} />}
      {!suspended && phase === 'shutdown' && <div className="x10-off">
        <button type="button" onClick={() => powerShell('start')}>{t('power.on')}</button>
      </div>}
      {asleep && <div className="x10-off" />}
      {nightLight && <div className="x10-night" />}
      {brightness < 100 && <div className="x10-dim" style={{ opacity: (100 - brightness) / 130 }} />}
    </main>
  )
}
