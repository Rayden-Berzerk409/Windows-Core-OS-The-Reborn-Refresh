import { useEffect, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'
import { useMShellUI } from '../mshell/mshell.ui'
import { OOBEProgressRing } from '../oobe/components/OOBEProgressRing'
import { useDesktopStore } from '../shell/core/desktop.store'
import { stopStartupSound } from '../shell/core/sound'
import { KioskLock, KioskSignIn } from './access/KioskAccess'
import { KioskStartup } from './access/KioskStartup'
import { kioskWallpaper } from './core/kiosk.assets'
import { useDevicePulse } from './core/kiosk.hooks'
import { useKioskStore } from './core/kiosk.store'
import { Kiosk } from './home/Kiosk'
import './kiosk.css'
import './apps/apps.css'

/* Kiosk: the shell of dedicated devices, heir of Windows 10 IoT Core. */
export function KioskExperience({ suspended }: { suspended: boolean }) {
  const { t } = useTranslation(['kiosk', 'desktop'])
  const phase = useSystemStore(state => state.phase)
  const accent = useSystemStore(state => state.preferences.accentColor)
  const transparency = useSystemStore(state => state.preferences.transparency)
  const { reducedMotion } = useSystemEnvironment()
  const theme = useKioskStore(state => state.theme)
  const wallpaper = useKioskStore(state => state.wallpaper)
  const active = useKioskStore(state => state.active)
  const brightness = useDesktopStore(state => state.brightness)
  const covered = useMShellUI(state => state.view !== null)
  const shown = suspended ? null : phase
  const access = shown === 'lockscreen' || shown === 'signin'

  useDevicePulse(!suspended && phase !== 'shutdown' && phase !== 'shell-startup')

  // Another shell may hand over an already authenticated desktop.
  useEffect(() => { if (shown === 'desktop') useKioskStore.getState().enter() }, [shown])

  // Turning the device off or leaving for another shell silences it.
  const silent = suspended || phase === 'shutdown'
  useEffect(() => { if (silent) stopStartupSound() }, [silent])

  useEffect(() => {
    if (shown !== 'shell-welcome') return
    const timer = window.setTimeout(() => useSystemStore.getState().finishShellWelcome(), reducedMotion ? 900 : 2400)
    return () => window.clearTimeout(timer)
  }, [reducedMotion, shown])

  return (
    <main className="kiosk" data-theme={shown === 'desktop' ? theme : 'dark'} data-reduced={reducedMotion} data-transparency={transparency}
      style={{
        '--accent': accent, '--picture': `url("${kioskWallpaper(wallpaper)}")`,
        '--picture-blurred': `url("${kioskWallpaper(wallpaper, '-blurred')}")`,
      } as CSSProperties}>
      {/* The apps stay open while another shell is in use. */}
      {active && <div className="ki-layer" hidden={shown !== 'desktop'} inert={covered}><Kiosk /></div>}
      {shown === 'shell-startup' && <KioskStartup reducedMotion={reducedMotion} />}
      {access && <div className="ki-access" data-stage={shown} inert={covered}>{shown === 'signin' ? <KioskSignIn /> : <KioskLock />}</div>}
      {shown === 'shell-welcome' && <div className="ki-welcome">
        <h1>{t('access.welcome')}</h1><p>{t('access.preparing')}</p><OOBEProgressRing size={48} label={t('access.preparing')} /></div>}
      {shown === 'shutdown' && <div className="ki-off">
        <button type="button" onClick={() => useSystemStore.getState().powerShell('start')}>{t('desktop:power.on')}</button></div>}
      {!suspended && brightness < 100 && <div className="ki-dim" style={{ opacity: (100 - brightness) / 130 }} />}
    </main>
  )
}
