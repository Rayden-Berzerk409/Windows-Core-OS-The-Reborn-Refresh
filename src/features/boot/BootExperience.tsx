import type { BootSession } from '../../core/boot/boot.types'
import { useSystemStore } from '../../core/state/system.store'
import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useBootLifecycle } from './useBootLifecycle'
import { BootBranding } from './components/BootBranding'
import { WindowsLoadingRing } from './components/WindowsLoadingRing'
import { SetupCommandFlash } from './components/SetupCommandFlash'
import './BootExperience.css'

export function BootExperience({ session }: { session: BootSession }) {
  const progress = useBootLifecycle(session)
  const { reducedMotion } = useSystemEnvironment()
  const installation = session.context === 'installation-media'
  const stage = progress.stage
  const showLogo = !installation || stage === 'oem-power-on' || stage === 'boot-manager-loading'
  const showRing = installation && (stage === 'boot-manager-loading' || stage === 'winpe-initialization')
  return <main className="wcos-boot-surface" data-stage={installation ? stage : session.context}>
    {showLogo && <BootBranding oem={session.oem} dellLogoVariant={session.dellLogoVariant} />}
    {showRing && <WindowsLoadingRing reducedMotion={reducedMotion} />}
    {installation && stage === 'setup-command-flash' && <SetupCommandFlash />}
    <span className="wcos-boot-sr" role="status">{installation ? stage : 'Installed system — pending implementation'}</span>
    <button className="wcos-boot-reset" onClick={() => useSystemStore.getState().resetSystem()}>Reset virtual session</button>
  </main>
}
