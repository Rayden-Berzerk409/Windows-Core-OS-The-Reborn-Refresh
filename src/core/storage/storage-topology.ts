import { ALIGNMENT_SECTORS, MBR_MAX_SECTORS } from './storage.constants'
import { isSectorCount } from './storage.units'
import type { StorageTopology, VirtualDisk, StorageRegion } from './storage.types'
import type { StorageDiskDefinition, StorageProfileId } from './storage-profile.types'
import { getStorageProfile, defaultStorageProfileId } from './storage-profile.catalog'
export function createEmptyDisk(definition: StorageDiskDefinition, number: number): VirtualDisk {
 const { sectorCount, style, medium } = definition
 const leading = ALIGNMENT_SECTORS
 const trailing = style === 'gpt' ? ALIGNMENT_SECTORS : 0
 if (!Number.isSafeInteger(number) || number < 0 || !isSectorCount(sectorCount) || sectorCount <= leading + trailing || (style !== 'gpt' && style !== 'mbr') || (style === 'mbr' && sectorCount > MBR_MAX_SECTORS)) throw new RangeError('Invalid disk definition')
 const id = `disk-${number}`
 const regions: StorageRegion[] = [{id:`${id}:leading`,kind:'reserved',purpose:'leading',startLba:0,sectorCount:leading},{id:`${id}:free:0`,kind:'unallocated',startLba:leading,sectorCount:sectorCount-leading-trailing}]
 if (trailing) regions.push({id:`${id}:trailing`,kind:'reserved',purpose:'trailing',startLba:sectorCount-trailing,sectorCount:trailing})
 return {id,number,medium,style,sectorCount,online:true,readOnly:false,regions}
}
export function createStorageTopology(id: StorageProfileId = defaultStorageProfileId): StorageTopology { const profile = getStorageProfile(id); return {firmware:profile.firmware,disks:profile.disks.map(createEmptyDisk)} }
