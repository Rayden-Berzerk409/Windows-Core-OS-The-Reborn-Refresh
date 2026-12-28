import { useSystemStore } from '../../../core/state/system.store'
import { useVirtualNetworkStore } from '../../../core/network'
import { useOOBEStore } from './oobe.store'

/** A single production/laboratory handover, before synchronous OOBE cleanup. */
export function handoverCompletedOOBE(): boolean {
  const oobe = useOOBEStore.getState()
  if (!oobe.completeSession()) return false

  const { additionalKeyboardLayouts, ...regional } = oobe.configuration
  const connection = useVirtualNetworkStore.getState().connection

  return useSystemStore.getState().beginShellSession({
    regional,
    additionalKeyboardLayouts,
    offline: oobe.offline,
    services: oobe.services,
    connection: oobe.offline ? null : connection,
  })
}
