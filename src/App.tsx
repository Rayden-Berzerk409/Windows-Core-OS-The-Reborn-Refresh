import { ExperienceConfiguration } from './features/boot/ExperienceConfiguration'
import { BootExperience } from './features/boot/BootExperience'
import SetupExperience from './features/setup/SetupExperience'
import { BootToSetupEntrance } from './features/boot/BootToSetupEntrance'
import { useSystemStore } from './core/state/system.store'
import { RestartTransition } from './features/lifecycle/RestartTransition'

export default function App() {
  const phase = useSystemStore(state => state.phase)
  const session = useSystemStore(state => state.bootSession)
  return <>
    {phase === 'experience-configuration' && <ExperienceConfiguration />}
    {(phase === 'setup' || phase === 'restart') && <BootToSetupEntrance restarting={phase === 'restart'}><SetupExperience /></BootToSetupEntrance>}
    {phase === 'restart' && <RestartTransition />}
    {phase === 'boot' && (session ? <BootExperience session={session} /> : <div style={{ position: 'fixed', inset: 0, background: '#000' }} />)}
  </>
}
