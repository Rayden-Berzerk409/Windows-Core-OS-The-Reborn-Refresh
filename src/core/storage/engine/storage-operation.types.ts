import type { StorageTopology } from '../storage.types'
import type { StorageIntegrityIssue } from '../storage-invariants'
export type StorageOperation =
 | { readonly type: 'create'; readonly diskId: string; readonly regionId: string; readonly sizeMiB: number }
 | { readonly type: 'delete'; readonly diskId: string; readonly regionId: string; readonly confirmedReserved?: boolean }
 | { readonly type: 'format'; readonly diskId: string; readonly regionId: string }
 | { readonly type: 'extend'; readonly diskId: string; readonly regionId: string; readonly sizeMiB: number }
export type StorageOperationError = 'storage-integrity-failed' | 'disk-not-found' | 'disk-offline' | 'disk-read-only' | 'region-not-found' | 'partition-incompatible' | 'partition-size-invalid' | 'partition-limit-reached' | 'reserved-confirmation-required' | 'insufficient-contiguous-space' | 'invalid-operation'
export type StorageOperationResult =
 | { readonly success: true; readonly topology: StorageTopology; readonly selectedRegionId: string }
 | { readonly success: false; readonly topology: StorageTopology; readonly error: StorageOperationError; readonly issues?: readonly StorageIntegrityIssue[] }
