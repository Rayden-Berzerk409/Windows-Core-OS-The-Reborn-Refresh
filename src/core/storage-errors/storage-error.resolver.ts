import { storageErrorCatalog, isStorageErrorId } from './storage-error.catalog'
import type { StorageErrorContext, StorageErrorResolution } from './storage-error.types'
const contexts: readonly StorageErrorContext[] = ['validation', 'refresh', 'create', 'delete', 'format', 'extend', 'provisioning']
export function resolveStorageError(errorId: unknown, context: StorageErrorContext): StorageErrorResolution | null {
  if (!isStorageErrorId(errorId) || !contexts.includes(context)) return null
  const base = { errorId, context, messageKey: storageErrorCatalog[errorId].messageKey }
  if (errorId === 'storage-session-unavailable' || errorId === 'unknown-shell') return { ...base, presentation: 'navigation-guard' }
  if (errorId === 'storage-integrity-failed') return { ...base, presentation: 'setup-error', setupErrorId: 'storage-integrity-failed' }
  if (errorId === 'reserved-confirmation-required' && context === 'delete') return { ...base, presentation: 'confirmation' }
  if (context === 'provisioning' && (errorId === 'invalid-operation' || errorId === 'reserved-confirmation-required')) return { ...base, presentation: 'setup-error', setupErrorId: 'partition-provisioning-failed' }
  if (context === 'validation' || context === 'provisioning') return { ...base, presentation: 'inline' }
  return { ...base, presentation: 'dialog' }
}
