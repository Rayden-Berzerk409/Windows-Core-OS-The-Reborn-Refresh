import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { LockClosed20Regular } from '@fluentui/react-icons'

import { canManage, type Swap } from '../../core/mshell/mshell.policy'
import { useVirtualNetworkStore } from '../../core/network'
import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'
import { useDesktopStore } from '../shell/core/desktop.store'
import { ShellExperience } from '../shell/ShellExperience'
import { useMShellUI } from './mshell.ui'
import { ShellStore } from './ShellStore'
import { ShellStrip } from './ShellStrip'
import { ShellSwitch } from './ShellSwitch'
import { StandbyWorkspace } from './StandbyWorkspace'
import './mshell.css'

const DISSOLVE = 700

/* Morphable Shell: internal name of the live change of shell. The visitor only
   reads "Change your Windows experience". */
export function MShellHost() {
  const { t } = useTranslation('desktop')
  const phase = useSystemStore(state => state.phase)
  const shell = useSystemStore(state => state.installedShellSession?.shell)
  const provisioning = useSystemStore(state => state.mshellJob !== null)
  const swap = useSystemStore(state => state.mshellSwap)
  const transparency = useSystemStore(state => state.preferences.transparency)
  const accent = useSystemStore(state => state.preferences.accentColor)
  const online = useVirtualNetworkStore(state => !!state.connection?.internetAvailable)
  const readyKey = useSystemStore(state => Object.entries(state.shells)
    .filter(([, status]) => status === 'active' || status === 'ready').map(([id]) => id).join(','))
  const theme = useDesktopStore(state => state.theme)
  const covered = useDesktopStore(state => !!state.leaving || state.asleep || !!state.confirming)
  const { view: requested, target } = useMShellUI()
  const { reducedMotion } = useSystemEnvironment()
  const opener = useRef<HTMLElement | null>(null)

  const allowed = canManage(phase) && !covered
  const view = allowed ? requested : null
  const x10 = shell === 'windows-10x'
  const locked = phase === 'lockscreen' || phase === 'signin'
  const switching = phase === 'shell-transition'
  // The task view belongs to the Windows 10X desktop; the rest covers it.
  const own = x10 && phase === 'desktop' && view === 'overview'

  /* The screen of the change dissolves over the shell it has uncovered. */
  const [last, setLast] = useState<Swap | null>(null)
  if (swap && swap !== last) setLast(swap)
  const dissolving = !!last && !swap
  useEffect(() => {
    if (!dissolving) return
    const timer = window.setTimeout(() => setLast(null), DISSOLVE)
    return () => window.clearTimeout(timer)
  }, [dissolving])

  useEffect(() => { if (readyKey) useSystemStore.getState().syncMShellBackups(online) }, [online, readyKey])
  useEffect(() => () => useMShellUI.getState().close(), [])

  useEffect(() => {
    if (!provisioning) return
    const timer = window.setInterval(() => {
      const state = useSystemStore.getState()
      if (state.mshellJob) state.tickMShellJob(state.mshellJob, !!useVirtualNetworkStore.getState().connection?.internetAvailable)
    }, 200)
    return () => window.clearInterval(timer)
  }, [provisioning])

  useEffect(() => {
    if (!swap) return
    const timer = window.setTimeout(() => {
      if (!useSystemStore.getState().completeMShellSwap(swap)) return
      // Whoever arrives at the desktop is already signed in.
      if (swap.returnPhase === 'desktop') useDesktopStore.getState().update({ signedIn: true })
    }, swap.duration)
    return () => window.clearTimeout(timer)
  }, [swap])

  // The focus returns to the button that opened the surface.
  const open = view !== null
  useEffect(() => {
    if (!open) return
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return () => { requestAnimationFrame(() => opener.current?.focus()) }
  }, [open])

  const key = useCallback((event: KeyboardEvent) => {
    const ui = useMShellUI.getState()
    if (event.key === 'Escape' && ui.view) ui.back()
    else if (event.metaKey && event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.shiftKey) {
      event.preventDefault()
      if (ui.view) ui.close()
      else ui.open('overview')
    }
  }, [])
  useEffect(() => {
    if (!allowed) return
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [allowed, key])

  const blocked = open && !own
  const change = swap ?? last
  const wanted = view === 'switch' ? target : null
  return (
    <div className="mshell-ui" data-theme={theme} data-reduced={reducedMotion} data-transparency={transparency} style={{ '--accent': accent } as CSSProperties}>
      {/* The approved shell stays alive, with its embedded pages, while suspended. */}
      <div className="mshell-retained" hidden={!x10 || switching} inert={blocked || !x10 || switching}>
        <ShellExperience suspended={!x10 || switching} />
      </div>
      {shell && !x10 && !switching && <div inert={blocked}><StandbyWorkspace shell={shell} /></div>}
      {view === 'overview' && !own && <div className="mshell-panel" role="dialog" aria-modal="true" aria-label={t('mshell.title')}
        onClick={() => useMShellUI.getState().close()}>
        {locked && <p><LockClosed20Regular />{t('mshell.locked')}</p>}
        <ShellStrip locked={locked} />
      </div>}
      {view === 'store' && <ShellStore />}
      {shell && (wanted || change) && <ShellSwitch from={change?.from ?? shell} target={change?.target ?? wanted ?? shell}
        swap={change} locked={locked} leaving={dissolving} />}
    </div>
  )
}
