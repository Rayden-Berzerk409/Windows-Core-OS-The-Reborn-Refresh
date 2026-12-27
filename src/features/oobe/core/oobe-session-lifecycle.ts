
import { useSystemStore } from '../../../core/state/system.store'

import {
  useVirtualNetworkStore,
} from '../../../core/network/network.store'

import { useOOBEStore } from './oobe.store'

/* ========================================
   WCOS OOBE Session Lifecycle
   Contextual Session Cleanup — V1.0
   ======================================== */

export function resetOOBETransientState(): void {
  useVirtualNetworkStore
    .getState()
    .resetNetwork()

  useOOBEStore
    .getState()
    .resetSession()
}

/* SYSTEM PHASE OBSERVATION */

export function initializeOOBESessionLifecycle():
  () => void {

  return useSystemStore.subscribe(
    (state, previousState) => {

      const leavingOOBE =
        previousState.phase === 'oobe' &&
        state.phase !== 'oobe'

      if (leavingOOBE) {
        resetOOBETransientState()
        return
      }

      const resumingOOBE =
        previousState.phase !== 'oobe' &&
        state.phase === 'oobe' &&
        state.oobeResume !== null

      if (resumingOOBE) {
        useOOBEStore
          .getState()
          .initializeSession()
      }
    },
  )
}
