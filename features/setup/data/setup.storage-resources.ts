import type { PartitionKind, StorageMedium, FileSystemType, PartitionStyle, FirmwareMode, VirtualDisk, StorageRegion } from '../../../core/storage/storage.types'

export const partitionKindResourceKeys = {
  primary: 'storage.regions.primary', efi: 'storage.regions.efi', msr: 'storage.regions.msr',
  'system-reserved': 'storage.regions.systemReserved', recovery: 'storage.regions.recovery',
} as const satisfies Record<PartitionKind, string>
export const storageMediumResourceKeys = { hdd: 'storage.media.hdd', 'sata-ssd': 'storage.media.sata-ssd', 'nvme-ssd': 'storage.media.nvme-ssd' } as const satisfies Record<StorageMedium, string>
export const fileSystemResourceKeys = { ntfs: 'storage.fileSystems.ntfs', fat32: 'storage.fileSystems.fat32', raw: 'storage.fileSystems.raw', none: 'storage.fileSystems.none' } as const satisfies Record<FileSystemType, string>
export const partitionStyleResourceKeys = { gpt: 'storage.styles.gpt', mbr: 'storage.styles.mbr' } as const satisfies Record<PartitionStyle, string>
export const firmwareResourceKeys = { uefi: 'storage.firmware.uefi', 'legacy-bios': 'storage.firmware.legacy-bios' } as const satisfies Record<FirmwareMode, string>
export function getStorageRegionTypeKey(region: StorageRegion): string {
  return region.kind === 'partition' ? partitionKindResourceKeys[region.partitionKind] : region.kind === 'reserved' ? 'storage.regions.reserved' : 'storage.regions.unallocatedType'
}
export function getStorageRegionNameResource(disk: VirtualDisk, regionId: string): { key: string; values: Record<string, number> } | null {
  const ordered = [...disk.regions].sort((a,b) => a.startLba - b.startLba)
  const region = ordered.find(r => r.id === regionId)
  if (!region || region.kind === 'reserved') return null
  if (region.kind === 'unallocated') return { key: 'storage.regions.unallocated', values: { disk: disk.number } }
  return { key: 'storage.regions.partition', values: { disk: disk.number, partition: ordered.filter(r => r.kind === 'partition').findIndex(r => r.id === regionId) + 1 } }
}
