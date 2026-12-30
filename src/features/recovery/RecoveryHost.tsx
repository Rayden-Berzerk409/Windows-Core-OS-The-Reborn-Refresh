import { useEffect } from 'react'

import { useSystemStore } from '../../core/state/system.store'
import { FirmwareMenu } from './FirmwareMenu'
import { RecoveryExperience } from './RecoveryExperience'
import { useStartupKeys } from './useStartupKeys'
import './recovery.css'

/* Core Recovery lives beside the shells, never inside them: it works when
   none of them does. */
export function RecoveryHost() {
  const phase = useSystemStore(state => state.phase)
  useStartupKeys()

  // Shift + Restart, from any shell. `ask` opens a question, `yes` answers it.
  useEffect(() => {
    function click(event: MouseEvent) {
      const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-restart]') : null
      if (!button) return
      if (event.shiftKey && button.dataset.restart !== 'no') useSystemStore.getState().requestRecovery('shift')
      else if (button.dataset.restart !== 'yes') useSystemStore.getState().requestRecovery(null)
    }
    window.addEventListener('click', click, true)
    return () => window.removeEventListener('click', click, true)
  }, [])

  return <>
    {phase === 'recovery' && <RecoveryExperience />}
    {phase === 'firmware' && <FirmwareMenu />}
  </>
}
