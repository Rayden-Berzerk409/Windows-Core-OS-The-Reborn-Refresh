import { ALIGNMENT_SECTORS, MBR_MAX_SECTORS, PARTITION_LIMIT } from './storage.constants'
import { isSectorCount, endLbaExclusive } from './storage.units'
import type { StorageTopology, StorageRegion } from './storage.types'
export interface StorageIntegrityIssue { readonly code: string; readonly diskId: string; readonly regionId?: string }
export function validateStorageTopology(topology: StorageTopology): readonly StorageIntegrityIssue[] {
 const issues: StorageIntegrityIssue[] = []; const ids = new Set<string>(); const numbers = new Set<number>()
 for (const disk of topology.disks) {
  const issue = (code: string, regionId?: string) => issues.push({code,diskId:disk.id,...(regionId === undefined ? {} : {regionId})})
  if (!disk.id || ids.has(disk.id)) issue('duplicate-or-empty-id'); ids.add(disk.id)
  if (!Number.isSafeInteger(disk.number) || disk.number < 0 || numbers.has(disk.number)) issue('invalid-disk-number'); numbers.add(disk.number)
  if (!isSectorCount(disk.sectorCount) || disk.sectorCount <= 0) issue('invalid-disk-capacity')
  if (disk.style === 'mbr' && disk.sectorCount > MBR_MAX_SECTORS) issue('mbr-address-limit')
  let cursor = 0; let previous: StorageRegion | undefined; let count = 0
  for (const region of disk.regions) {
   if (!region.id || ids.has(region.id)) issue('duplicate-or-empty-id',region.id); ids.add(region.id)
   if (!isSectorCount(region.startLba) || !isSectorCount(region.sectorCount) || region.sectorCount <= 0) issue('invalid-region-capacity',region.id)
   if (region.startLba !== cursor) issue('gap-overlap-or-order',region.id)
   cursor = endLbaExclusive(region)
   if (!isSectorCount(cursor) || cursor > disk.sectorCount) issue('region-out-of-bounds',region.id)
   if (previous?.kind === 'unallocated' && region.kind === 'unallocated') issue('adjacent-free-regions',region.id)
   if (region.kind === 'partition') {
    count++
    if (region.startLba % ALIGNMENT_SECTORS !== 0) issue('unaligned-partition',region.id)
    if (!isSectorCount(region.usedSectors) || region.usedSectors > region.sectorCount) issue('invalid-used-capacity',region.id)
    if ((disk.style === 'mbr' && (region.partitionKind === 'efi' || region.partitionKind === 'msr')) || (disk.style === 'gpt' && region.partitionKind === 'system-reserved')) issue('partition-kind-incompatible',region.id)
    if ((region.partitionKind === 'efi' && region.fileSystem !== 'fat32') || (region.partitionKind === 'msr' && region.fileSystem !== 'none') || ((region.partitionKind === 'recovery' || region.partitionKind === 'system-reserved') && region.fileSystem !== 'ntfs') || (region.partitionKind === 'primary' && region.fileSystem === 'none') || ((region.fileSystem === 'none' || region.fileSystem === 'raw') && region.usedSectors !== 0)) issue('invalid-file-system',region.id)
   }
   if (region.kind === 'reserved' && !((region.purpose === 'leading' && region.startLba === 0 && region.sectorCount === ALIGNMENT_SECTORS) || (region.purpose === 'trailing' && disk.style === 'gpt' && cursor === disk.sectorCount && region.sectorCount === ALIGNMENT_SECTORS))) issue('invalid-reserved-region',region.id)
   previous = region
  }
  if (cursor !== disk.sectorCount) issue('capacity-mismatch')
  if (count > PARTITION_LIMIT[disk.style]) issue('partition-limit')
  const first = disk.regions[0]; const last = disk.regions[disk.regions.length-1]
  if (first?.kind !== 'reserved' || first.purpose !== 'leading') issue('missing-leading-reservation')
  if (disk.style === 'gpt' && (last?.kind !== 'reserved' || last.purpose !== 'trailing')) issue('missing-trailing-reservation')
 }
 return issues
}
