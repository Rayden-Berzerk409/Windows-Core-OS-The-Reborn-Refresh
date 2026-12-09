import { ALIGNMENT_SECTORS, PARTITION_LIMIT } from '../storage.constants'
import { isSectorCount, endLbaExclusive } from '../storage.units'
import { validateStorageTopology } from '../storage-invariants'
import type { StorageRegion, StorageTopology, VirtualPartition } from '../storage.types'
import type { StorageOperation, StorageOperationError, StorageOperationResult } from './storage-operation.types'

export function executeStorageOperation(topology: StorageTopology, operation: StorageOperation): StorageOperationResult {
 const reject = (error: StorageOperationError): StorageOperationResult => ({success:false,topology,error})
 const issues = validateStorageTopology(topology)
 if (issues.length) return {success:false,topology,error:'storage-integrity-failed',issues}
 const disk = topology.disks.find(d => d.id === operation.diskId)
 if (!disk) return reject('disk-not-found')
 if (!disk.online) return reject('disk-offline')
 if (disk.readOnly) return reject('disk-read-only')
 const index = disk.regions.findIndex(r => r.id === operation.regionId)
 const region = disk.regions[index]
 if (!region) return reject('region-not-found')
 const ids = new Set(topology.disks.flatMap(d => [d.id,...d.regions.map(r => r.id)]))
 const freshId = (kind: string, start: number): string => {
  const base = `${disk.id}:${kind}:${start}`
  let id = base; let suffix = 0
  while (ids.has(id)) id = `${base}:${++suffix}`
  ids.add(id); return id
 }
 const free = (startLba: number, sectorCount: number): StorageRegion => ({kind:'unallocated',id:freshId('free',startLba),startLba,sectorCount})
 const regions = [...disk.regions]
 let selectedRegionId = region.id
 const size = (mib: number): number => Number.isSafeInteger(mib) && mib > 0 && isSectorCount(mib * ALIGNMENT_SECTORS) ? mib * ALIGNMENT_SECTORS : 0
 switch (operation.type) {
  case 'create': {
   if (region.kind !== 'unallocated') return reject('partition-incompatible')
   const count = size(operation.sizeMiB)
   if (!count) return reject('partition-size-invalid')
   if (disk.regions.filter(r => r.kind === 'partition').length >= PARTITION_LIMIT[disk.style]) return reject('partition-limit-reached')
   const start = Math.ceil(region.startLba / ALIGNMENT_SECTORS) * ALIGNMENT_SECTORS
   const end = endLbaExclusive(region)
   if (start > end || count > end - start) return reject('insufficient-contiguous-space')
   const partition: VirtualPartition = {kind:'partition',id:freshId('partition',start),startLba:start,sectorCount:count,partitionKind:'primary',fileSystem:'raw',usedSectors:0}
   const replacement: StorageRegion[] = []
   if (start > region.startLba) replacement.push(free(region.startLba,start-region.startLba))
   replacement.push(partition)
   if (start+count < end) replacement.push(free(start+count,end-start-count))
   regions.splice(index,1,...replacement); selectedRegionId = partition.id; break
  }
  case 'delete': {
   if (region.kind !== 'partition') return reject('partition-incompatible')
   if (region.partitionKind !== 'primary' && operation.confirmedReserved !== true) return reject('reserved-confirmation-required')
   const left = regions[index-1]; const right = regions[index+1]
   const mergeLeft = left?.kind === 'unallocated'; const mergeRight = right?.kind === 'unallocated'
   const start = mergeLeft ? left.startLba : region.startLba
   const end = mergeRight ? endLbaExclusive(right) : endLbaExclusive(region)
   const replacement = free(start,end-start)
   regions.splice(index-(mergeLeft?1:0),1+(mergeLeft?1:0)+(mergeRight?1:0),replacement)
   selectedRegionId = replacement.id; break
  }
  case 'format': {
   if (region.kind !== 'partition' || region.partitionKind !== 'primary') return reject('partition-incompatible')
   regions[index] = {...region,fileSystem:'ntfs',usedSectors:0}; break
  }
  case 'extend': {
   if (region.kind !== 'partition' || region.partitionKind !== 'primary' || (region.fileSystem !== 'raw' && region.fileSystem !== 'ntfs')) return reject('partition-incompatible')
   const count = size(operation.sizeMiB)
   if (!count) return reject('partition-size-invalid')
   const next = regions[index+1]
   if (next?.kind !== 'unallocated' || count > next.sectorCount) return reject('insufficient-contiguous-space')
   regions[index] = {...region,sectorCount:region.sectorCount+count}
   if (count === next.sectorCount) regions.splice(index+1,1)
   else regions[index+1] = free(next.startLba+count,next.sectorCount-count)
   break
  }
  default: return reject('invalid-operation')
 }
 const candidate: StorageTopology = {...topology,disks:topology.disks.map(d => d === disk ? {...disk,regions} : d)}
 const candidateIssues = validateStorageTopology(candidate)
 if (candidateIssues.length) return {success:false,topology,error:'storage-integrity-failed',issues:candidateIssues}
 return {success:true,topology:candidate,selectedRegionId}
}
