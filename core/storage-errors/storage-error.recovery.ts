import { validateStorageTopology } from '../storage'
import type { StorageTopology } from '../storage'
export function resolveStorageRecovery(topology: StorageTopology | null) {
  const status = topology === null ? 'unavailable' : validateStorageTopology(topology).length === 0 ? 'valid' : 'invalid'
  return { status, destination: 'partition', preserveTopology: true, automaticReset: false, operationsAllowed: status === 'valid', confirmationAllowed: status === 'valid', explicitResetRequired: status === 'invalid' } as const
}
