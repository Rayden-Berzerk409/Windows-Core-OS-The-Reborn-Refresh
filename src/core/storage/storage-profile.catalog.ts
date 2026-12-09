import type { StorageProfile, StorageProfileId, StorageDiskDefinition } from './storage-profile.types'
import { mibToSectors } from './storage.units'
const disk = (medium: StorageDiskDefinition['medium'], mib: number): StorageDiskDefinition => ({ medium, style: 'gpt', sectorCount: mibToSectors(mib) })
export const defaultStorageProfileId: StorageProfileId = 'legacy-120'
export const storageProfileCatalog = {
 'legacy-120': { id: 'legacy-120', firmware: 'uefi', disks: [disk('hdd', 122921)] },
 'modern-512': { id: 'modern-512', firmware: 'uefi', disks: [disk('nvme-ssd', 524288)] },
 'performance-dual': { id: 'performance-dual', firmware: 'uefi', disks: [disk('nvme-ssd', 524288), disk('sata-ssd', 1048576)] },
 'workstation-multi': { id: 'workstation-multi', firmware: 'uefi', disks: [disk('nvme-ssd', 1048576), disk('sata-ssd', 2097152), disk('hdd', 2097152)] },
} as const satisfies Record<StorageProfileId, StorageProfile>
export function getStorageProfile(id: StorageProfileId): StorageProfile { if (!Object.prototype.hasOwnProperty.call(storageProfileCatalog,id)) throw new RangeError('Unknown storage profile'); return storageProfileCatalog[id] }
