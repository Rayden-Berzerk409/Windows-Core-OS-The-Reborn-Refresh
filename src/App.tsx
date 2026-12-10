import SetupExperience from './features/setup/SetupExperience'
import { useSystemStore } from './core/state/system.store'
import { RestartTransition } from './features/lifecycle/RestartTransition'

export default function App() {
  const phase = useSystemStore(state => state.phase)
  return <>
    {(phase === 'setup' || phase === 'restart') && <div inert={phase === 'restart'} style={{ display: 'contents' }}><SetupExperience /></div>}
    {phase === 'restart' && <RestartTransition />}
    {phase === 'boot' && <div style={{ position: 'fixed', inset: 0, background: '#000' }} />}
  </>
}
