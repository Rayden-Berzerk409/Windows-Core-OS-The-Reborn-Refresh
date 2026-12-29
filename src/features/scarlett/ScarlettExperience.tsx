import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'
import { PadHost } from '../gamepad/PadHost'
import { useMShellUI } from '../mshell/mshell.ui'
import { useDesktopStore } from '../shell/core/desktop.store'
import { ScarlettSignIn } from './access/ScarlettSignIn'
import { ScarlettStartup } from './access/ScarlettStartup'
import { background, isAnimated } from './core/scarlett.catalog'
import { useScarlettStore } from './core/scarlett.store'
import { Backdrop } from './home/Backdrop'
import { Console } from './home/Console'
import './scarlett.css'

/* Scarlett: the shell for gaming, heir of the dashboard of Xbox Series X|S. */
export function ScarlettExperience({ suspended }: { suspended: boolean }) {
  const { t } = useTranslation(['scarlett', 'desktop'])
  const phase = useSystemStore(state => state.phase)
  const name = useSystemStore(state => state.userAccount?.displayName)
  const transparency = useSystemStore(state => state.preferences.transparency)
  const { reducedMotion } = useSystemEnvironment()
  const active = useScarlettStore(state => state.active)
  const accent = useScarlettStore(state => state.accent)
  const picture = useScarlettStore(state => state.background)
  const brightness = useDesktopStore(state => state.brightness)
  const covered = useMShellUI(state => state.view !== null)
  const playing = useScarlettStore(state => state.view.id === 'play')
  const [broken, setBroken] = useState(false)
  const shown = suspended ? null : phase
  const film = isAnimated(picture) && !reducedMotion && !broken

  // Another shell may hand over an already authenticated desktop.
  useEffect(() => { if (shown === 'desktop') useScarlettStore.getState().enter() }, [shown])

  useEffect(() => {
    if (shown !== 'shell-welcome') return
    const timer = window.setTimeout(() => useSystemStore.getState().finishShellWelcome(), reducedMotion ? 900 : 2200)
    return () => window.clearTimeout(timer)
  }, [reducedMotion, shown])

  return (
    <main className="scarlett" data-reduced={reducedMotion} data-transparency={transparency}
      style={{ '--accent': accent, '--picture': film ? 'none' : `url("${background(picture)}")`, '--picture-blurred': `url("${background(picture, '-blurred')}")` } as CSSProperties}>
      {!suspended && phase !== 'shutdown' && phase !== 'shell-startup' && <PadHost />}
      {film && phase !== 'shutdown' && <Backdrop running={!suspended && phase !== 'shell-startup' && !(phase === 'desktop' && playing)} onError={() => setBroken(true)} />}
      {/* The games and the place where one was stay while another shell is in use. */}
      {active && <div className="sc-layer" hidden={shown !== 'desktop'} inert={covered}><Console shown={shown === 'desktop' && !covered} /></div>}
      {shown === 'shell-startup' && <ScarlettStartup reducedMotion={reducedMotion} />}
      {(shown === 'lockscreen' || shown === 'signin') && <ScarlettSignIn key={shown} stage={shown} covered={covered} />}
      {shown === 'shell-welcome' && <div className="sc-hello"><h1>{t('access.hello', { name })}</h1></div>}
      {shown === 'shutdown' && <div className="sc-off">
        <button type="button" onClick={() => useSystemStore.getState().powerShell('start')}>{t('desktop:power.on')}</button></div>}
      {!suspended && brightness < 100 && <div className="sc-dim" style={{ opacity: (100 - brightness) / 130 }} />}
    </main>
  )
}
