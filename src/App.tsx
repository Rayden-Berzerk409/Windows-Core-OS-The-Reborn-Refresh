import { BootFoundationPreview, ExperienceConfigurationPreview } from './features/boot/BootFoundationPreview'
import SetupExperience from './features/setup/SetupExperience'
import { useSystemStore } from './core/state/system.store'
import { RestartTransition } from './features/lifecycle/RestartTransition'

export default function App() {
  const phase = useSystemStore(state => state.phase)
  const session = useSystemStore(state => state.bootSession)
  return <>
    {phase === 'experience-configuration' && <ExperienceConfigurationPreview />}
    {(phase === 'setup' || phase === 'restart') && <div inert={phase === 'restart'} style={{ display: 'contents' }}><SetupExperience /></div>}
    {phase === 'restart' && <RestartTransition />}
    {phase === 'boot' && (session ? <BootFoundationPreview session={session} /> : <div style={{ position: 'fixed', inset: 0, background: '#000' }} />)}
  </>
}
