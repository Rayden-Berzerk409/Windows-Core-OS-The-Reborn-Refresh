export type PartitionStyle = 'gpt' | 'mbr'
export type FirmwareMode = 'uefi' | 'legacy-bios'
export type StorageMedium = 'hdd' | 'sata-ssd' | 'nvme-ssd'
export type FileSystemType = 'ntfs' | 'fat32' | 'raw' | 'none'
export type PartitionKind = 'primary' | 'efi' | 'msr' | 'system-reserved' | 'recovery'
export interface RegionBase { readonly id: string; readonly startLba: number; readonly sectorCount: number }
export interface ReservedRegion extends RegionBase { readonly kind: 'reserved'; readonly purpose: 'leading' | 'trailing' }
export interface UnallocatedRegion extends RegionBase { readonly kind: 'unallocated' }
export interface VirtualPartition extends RegionBase { readonly kind: 'partition'; readonly partitionKind: PartitionKind; readonly fileSystem: FileSystemType; readonly usedSectors: number }
export type StorageRegion = ReservedRegion | UnallocatedRegion | VirtualPartition
export interface VirtualDisk { readonly id: string; readonly number: number; readonly medium: StorageMedium; readonly style: PartitionStyle; readonly sectorCount: number; readonly online: boolean; readonly readOnly: boolean; readonly regions: readonly StorageRegion[] }
export interface StorageTopology { readonly firmware: FirmwareMode; readonly disks: readonly VirtualDisk[] }
export interface InstallationStorageTarget { readonly diskId: string; readonly partitionId: string }
