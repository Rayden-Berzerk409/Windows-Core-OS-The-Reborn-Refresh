import { ExperienceConfiguration } from './features/boot/ExperienceConfiguration'
import { PostInstallationExperience } from './features/boot/PostInstallationExperience'
import { BootExperience } from './features/boot/BootExperience'
import SetupExperience from './features/setup/SetupExperience'
import { BootToSetupEntrance } from './features/boot/BootToSetupEntrance'
import { useSystemStore } from './core/state/system.store'
import { RestartTransition } from './features/lifecycle/RestartTransition'
import { OOBEExperience } from './features/oobe/OOBEExperience'
import { useEffect } from 'react'
import { ShellExperience } from './features/shell/ShellExperience'
import { isShellPhase } from './core/shell-session/shell-session.policy'

import {
  initializeOOBESessionLifecycle,
} from './features/oobe/core/oobe-session-lifecycle'
export default function App() {
  const phase = useSystemStore(state => state.phase)
  const session = useSystemStore(state => state.bootSession)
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
    {isShellPhase(phase) && <ShellExperience />}
  </>
}
