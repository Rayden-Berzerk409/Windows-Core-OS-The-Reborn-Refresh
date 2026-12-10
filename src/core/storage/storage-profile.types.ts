import type { FirmwareMode, PartitionStyle, StorageMedium } from './storage.types'
export type StorageProfileId = 'legacy-120' | 'modern-512' | 'performance-dual' | 'workstation-multi'
export interface StorageDiskDefinition { readonly medium: StorageMedium; readonly style: PartitionStyle; readonly sectorCount: number }
export interface StorageProfile { readonly id: StorageProfileId; readonly firmware: FirmwareMode; readonly disks: readonly StorageDiskDefinition[] }
