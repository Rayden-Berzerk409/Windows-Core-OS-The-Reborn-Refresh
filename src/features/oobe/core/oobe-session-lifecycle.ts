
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
        if (state.phase === 'shell-startup' && state.installedShellSession) {
          const network = useVirtualNetworkStore.getState()
          const connection = state.installedShellSession.connection
          const networks = network.networks
          resetOOBETransientState()
          if (connection) {
            useVirtualNetworkStore.setState({
              networks: [...networks],
              connection: { ...connection },
              selectedNetworkId: connection.networkId,
              status: 'connected',
              connectionStage: 'connected',
            })
          }
        } else if (
          state.phase === 'restart' &&
          state.oobeResume !== null &&
          state.oobeResume.point !== 'start'
        ) {
          // The device remembers its network and continues where it was.
          useOOBEStore.getState().resetSession()
        } else {
          resetOOBETransientState()
        }
        return
      }

      if (previousState.installedShellSession && !state.installedShellSession) {
        resetOOBETransientState()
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
