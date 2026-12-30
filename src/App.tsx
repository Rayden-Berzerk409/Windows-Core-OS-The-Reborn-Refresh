import { ExperienceConfiguration } from './features/boot/ExperienceConfiguration'
import { EndingExperience } from './features/ending/EndingExperience'
import { PostInstallationExperience } from './features/boot/PostInstallationExperience'
import { BootExperience } from './features/boot/BootExperience'
import SetupExperience from './features/setup/SetupExperience'
import { PowerOn } from './features/boot/PowerOn'
import { BootToSetupEntrance } from './features/boot/BootToSetupEntrance'
import { useSystemStore } from './core/state/system.store'
import { RestartTransition } from './features/lifecycle/RestartTransition'
import { OOBEExperience } from './features/oobe/OOBEExperience'
import { useEffect } from 'react'
import { MShellHost } from './features/mshell/MShellHost'
import { isShellPhase } from './core/shell-session/shell-session.policy'
import { blockingFault } from './core/recovery'
import { RecoveryHost } from './features/recovery/RecoveryHost'
import { StartupFailure } from './features/recovery/StartupFailure'
import { ScarlettFailure } from './features/scarlett/access/ScarlettFailure'

import {
  initializeOOBESessionLifecycle,
} from './features/oobe/core/oobe-session-lifecycle'
export default function App() {
  const phase = useSystemStore(state => state.phase)
  const activeShell = useSystemStore(state => state.activeShell)
  const session = useSystemStore(state => state.bootSession)
  const fault = useSystemStore(state => state.phase === 'shell-startup' ? blockingFault(state.faults, state.activeShell) : null)
  const powerOn = useSystemStore(state => state.phase === 'shell-startup' ? state.powerOn : null)
  const failedStarts = useSystemStore(state => state.failedStarts)
  useEffect(() => {
  return initializeOOBESessionLifecycle()
}, [])
  return <>
    {phase === 'experience-configuration' && <ExperienceConfiguration />}
    {(phase === 'setup' || (phase === 'restart' && session?.context === 'installed-system')) && <BootToSetupEntrance restarting={phase === 'restart'}><SetupExperience /></BootToSetupEntrance>}
    {phase === 'restart' && <RestartTransition />}
    {(phase === 'boot' || phase === 'device-preparation') && (session ? session.context === 'installation-media' ? <BootExperience session={session} /> : <PostInstallationExperience key={session.context} session={session} /> : <div style={{ position: 'fixed', inset: 0, background: '#000' }} />)}
    {phase === 'restart' &&
  (
    session?.context === 'first-experience' ||
    session?.context === 'oobe-restart'
  ) && (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: '#000',
      }}
    />
  )}
    {phase === 'oobe' && <OOBEExperience />}
    {isShellPhase(phase) && (powerOn ? <PowerOn key={`${failedStarts}-${powerOn}`} from={powerOn} onDone={useSystemStore.getState().finishPowerOn} /> : fault ? activeShell === 'scarlett' ? <ScarlettFailure key={failedStarts} fault={fault} /> : <StartupFailure key={failedStarts} fault={fault} /> : <MShellHost />)}
    {phase === 'ending' && <EndingExperience />}
    <RecoveryHost />
  </>
}
