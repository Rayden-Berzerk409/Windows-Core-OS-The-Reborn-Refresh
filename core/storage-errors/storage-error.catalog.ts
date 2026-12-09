import type { StorageErrorId, StorageErrorMetadata } from './storage-error.types'
export const storageErrorCatalog = {
  'auxiliary-space-unavailable': { id: 'auxiliary-space-unavailable', messageKey: 'storage.errors.auxiliary-space-unavailable' },
  'disk-not-found': { id: 'disk-not-found', messageKey: 'storage.errors.disk-not-found' },
  'disk-offline': { id: 'disk-offline', messageKey: 'storage.errors.disk-offline' },
  'disk-read-only': { id: 'disk-read-only', messageKey: 'storage.errors.disk-read-only' },
  'firmware-incompatible': { id: 'firmware-incompatible', messageKey: 'storage.errors.firmware-incompatible' },
  'format-required': { id: 'format-required', messageKey: 'storage.errors.format-required' },
  'insufficient-contiguous-space': { id: 'insufficient-contiguous-space', messageKey: 'storage.errors.insufficient-contiguous-space' },
  'insufficient-disk-space': { id: 'insufficient-disk-space', messageKey: 'storage.errors.insufficient-disk-space' },
  'invalid-operation': { id: 'invalid-operation', messageKey: 'storage.errors.invalid-operation' },
  'partition-incompatible': { id: 'partition-incompatible', messageKey: 'storage.errors.partition-incompatible' },
  'partition-limit-reached': { id: 'partition-limit-reached', messageKey: 'storage.errors.partition-limit-reached' },
  'partition-size-invalid': { id: 'partition-size-invalid', messageKey: 'storage.errors.partition-size-invalid' },
  'region-not-found': { id: 'region-not-found', messageKey: 'storage.errors.region-not-found' },
  'reserved-confirmation-required': { id: 'reserved-confirmation-required', messageKey: 'storage.errors.reserved-confirmation-required' },
  'storage-integrity-failed': { id: 'storage-integrity-failed', messageKey: 'storage.errors.storage-integrity-failed' },
  'storage-selection-required': { id: 'storage-selection-required', messageKey: 'storage.errors.storage-selection-required' },
  'storage-session-unavailable': { id: 'storage-session-unavailable', messageKey: 'storage.errors.storage-session-unavailable' },
  'unknown-shell': { id: 'unknown-shell', messageKey: 'storage.errors.unknown-shell' },
} as const satisfies Record<StorageErrorId, StorageErrorMetadata>
export const storageErrorMetadataList: readonly StorageErrorMetadata[] = Object.values(storageErrorCatalog)
export function isStorageErrorId(value: unknown): value is StorageErrorId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(storageErrorCatalog, value)
}
