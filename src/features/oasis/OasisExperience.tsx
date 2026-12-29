import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { HeadsetVr24Regular, Mic24Regular } from '@fluentui/react-icons'

import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'
import { useMShellUI } from '../mshell/mshell.ui'
import { useDesktopStore } from '../shell/core/desktop.store'
import { OasisLock, OasisMessage, OasisSignIn } from './access/OasisAccess'
import { OasisStartup } from './access/OasisStartup'
import { useOasisStore } from './core/oasis.store'
import { hush } from './core/sounds'
import { canListen, listen, stopListening } from './core/voice'
import { Home } from './home/Home'
import { WindowsLogo } from './home/WindowsLogo'
import { stage } from './world/stage'
import { World } from './world/World'
import { toggleVideo } from './xr/capture'
import { HeadsetCover, HeadsetPanels } from './xr/HeadsetLayer'
import { toggleStart, useHeadset } from './xr/hand'
import { enterHeadset, useHeadsetSupport } from './xr/session'
import './oasis.css'

/* Oasis: the shell of headsets, heir of Windows Holographic. */
export function OasisExperience({ suspended }: { suspended: boolean }) {
  const { t } = useTranslation(['oasis', 'desktop'])
  const phase = useSystemStore(state => state.phase)
  const { accentColor, displayLanguage, transparency } = useSystemStore(state => state.preferences)
  const { reducedMotion } = useSystemEnvironment()
  const { active, space, start, headset, hinted, recording, listening } = useOasisStore()
  const brightness = useDesktopStore(state => state.brightness)
  const covered = useMShellUI(state => state.view !== null)
  const [ready, setReady] = useState(false)
  const support = useHeadsetSupport()
  const shown = suspended ? null : phase, desktop = shown === 'desktop', off = suspended || phase === 'shutdown'

  // Another shell may hand over an already authenticated desktop.
  useEffect(() => { if (desktop) useOasisStore.getState().enter() }, [desktop])
  // A closed session neither listens, nor records, nor writes.
  useEffect(() => {
    if (desktop) return
    if (useOasisStore.getState().listening) stopListening()
    if (useOasisStore.getState().recording) toggleVideo()
    useHeadset.setState({ typing: null })
  }, [desktop])
  // Leaving for another shell, or turning the headset off, silences it.
  useEffect(() => { if (off) { hush(); stage.leave() } }, [off])
  // The windows of another shell are not in the headset.
  useEffect(() => { if (covered) stage.leave() }, [covered])

  useEffect(() => {
    if (shown !== 'shell-welcome') return
    const timer = window.setTimeout(() => useSystemStore.getState().finishShellWelcome(), reducedMotion ? 900 : 2400)
    return () => window.clearTimeout(timer)
  }, [reducedMotion, shown])

  useEffect(() => {
    if (!desktop || covered) return
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey) return
      const { target } = event, busy = target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A', 'SUMMARY'].includes(target.tagName))
      const { start: open, selected, set } = useOasisStore.getState()
      if (event.key === 'Escape' && (open !== 'closed' || selected !== null)) set({ start: 'closed', selected: null })
      else if (event.key === ' ' && !busy) { event.preventDefault(); toggleStart() }
    }
    const menu = (event: MouseEvent) => {
      if (!(event.target instanceof HTMLCanvasElement) || !event.target.closest('.oa-world')) return
      event.preventDefault()
      toggleStart()
    }
    window.addEventListener('keydown', key)
    window.addEventListener('contextmenu', menu)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('contextmenu', menu) }
  }, [covered, desktop])

  const dim = shown === 'lockscreen' ? .5 : shown === 'signin' ? .3 : shown === 'shell-welcome' ? .22 : 1
  return (
    <main className="oasis" data-reduced={reducedMotion} data-transparency={transparency} style={{ '--accent': accentColor } as CSSProperties}>
      {(phase !== 'shutdown' || suspended) && <World space={space} dim={dim} paused={suspended} free={desktop} concealed={phase === 'shell-startup'} reducedMotion={reducedMotion} onReady={() => setReady(true)}>
        {/* The windows stay where they were while another shell is in use. */}
        {active && <div className="oa-layer" hidden={!desktop} inert={!desktop || covered}><Home /></div>}
        {shown === 'shell-startup' && <OasisStartup ready={ready} reducedMotion={reducedMotion} />}
        {shown === 'lockscreen' && <OasisLock />}
        {shown === 'signin' && <OasisSignIn />}
        {shown === 'shell-welcome' && <OasisMessage title={t('access.welcome')} body={t('access.preparing')} />}
        {!suspended && <HeadsetPanels unlocked={desktop} />}
      </World>}
      {desktop && headset !== 'inside' && <nav className="oa-dock" inert={covered}>
        {!hinted && <p>{t('home.hint')}<button type="button" onClick={() => useOasisStore.getState().set({ hinted: true })}>{t('home.gotIt')}</button></p>}
        {canListen() && <button type="button" aria-pressed={listening} title={t('voice.title')} aria-label={t('voice.title')} onClick={() => listen(displayLanguage, key => t(key))}><Mic24Regular /></button>}
        <button type="button" data-start aria-expanded={start !== 'closed'} title={t('start.title')} aria-label={t('start.title')} onClick={toggleStart}><WindowsLogo /></button>
        {(support.vr || support.ar) && <button type="button" data-headset title={t('headset.enter')} aria-label={t('headset.enter')} onClick={() => { void enterHeadset(support.vr ? 'immersive-vr' : 'immersive-ar') }}><HeadsetVr24Regular /></button>}
      </nav>}
      {recording && <span className="oa-recording" role="status">{t('photos.recording')}</span>}
      <HeadsetCover />
      {shown === 'shutdown' && <div className="oa-off"><button type="button" onClick={() => useSystemStore.getState().powerShell('start')}>{t('desktop:power.on')}</button></div>}
      {!suspended && brightness < 100 && <div className="oa-dim" style={{ opacity: (100 - brightness) / 130 }} />}
    </main>
  )
}
