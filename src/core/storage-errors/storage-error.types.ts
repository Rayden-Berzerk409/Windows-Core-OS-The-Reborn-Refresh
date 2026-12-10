import type { StorageOperationError, InstallationStorageError } from '../storage'
import type { StorageSessionError } from '../types/system.types'
import type { SetupErrorId } from '../setup-errors/setup-error.types'
export type StorageErrorId = StorageOperationError | InstallationStorageError | StorageSessionError
export type StorageErrorContext = 'validation' | 'refresh' | 'create' | 'delete' | 'format' | 'extend' | 'provisioning'
export type StorageErrorPresentation = 'inline' | 'dialog' | 'confirmation' | 'setup-error' | 'navigation-guard'
export interface StorageErrorMetadata { readonly id: StorageErrorId; readonly messageKey: string }
export type StorageErrorResolution = { readonly errorId: StorageErrorId; readonly context: StorageErrorContext; readonly messageKey: string } & (
  | { readonly presentation: Exclude<StorageErrorPresentation, 'setup-error'> }
  | { readonly presentation: 'setup-error'; readonly setupErrorId: Extract<SetupErrorId, 'partition-provisioning-failed' | 'storage-integrity-failed'> }
)
export type StorageFeedbackState = { readonly status: 'idle' } | { readonly status: 'active'; readonly context: StorageErrorContext; readonly errorId: StorageErrorId }
