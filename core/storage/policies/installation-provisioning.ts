import { ALIGNMENT_SECTORS, PARTITION_LIMIT } from '../storage.constants'
import { validateStorageTopology } from '../storage-invariants'
import { endLbaExclusive, mibToSectors } from '../storage.units'
import type { StorageTopology, StorageRegion, VirtualPartition, UnallocatedRegion } from '../storage.types'
import type { InstallationStorageRequest, InstallationStorageResult, InstallationStorageError, AuxiliaryPartitionSpec } from './storage-policy.types'
import { isFirmwareCompatible } from './firmware.policy'
import { editionStorageCatalog } from './edition-storage.catalog'
import { partitionLayoutCatalog } from './partition-layout.catalog'

export function prepareInstallationStorage(topology: StorageTopology, request: InstallationStorageRequest): InstallationStorageResult {
 const reject = (error: InstallationStorageError): InstallationStorageResult => ({success:false,topology,error})
 if (validateStorageTopology(topology).length) return reject('storage-integrity-failed')
 if (!Object.prototype.hasOwnProperty.call(editionStorageCatalog,request.shellId)) return reject('unknown-shell')
 const requirement = editionStorageCatalog[request.shellId]
 const disk = topology.disks.find(d=>d.id===request.diskId)
 if (!disk) return reject('disk-not-found')
 if (!disk.online) return reject('disk-offline')
 if (disk.readOnly) return reject('disk-read-only')
 if (!isFirmwareCompatible(topology.firmware,disk.style)) return reject('firmware-incompatible')
 const selected = disk.regions.find(r=>r.id===request.regionId)
 if (!selected) return reject('region-not-found')
 if (selected.kind==='reserved' || (selected.kind==='partition' && selected.partitionKind!=='primary')) return reject('partition-incompatible')
 if (selected.kind==='partition' && selected.fileSystem!=='raw' && selected.fileSystem!=='ntfs') return reject('format-required')
 const specs: readonly AuxiliaryPartitionSpec[] = partitionLayoutCatalog[disk.style]
 const reused: string[] = []; const missing: AuxiliaryPartitionSpec[] = []
 for (const spec of specs) {
  const existing = disk.regions.find(r=>r.kind==='partition' && r.partitionKind===spec.kind && r.fileSystem===spec.fileSystem && r.sectorCount-r.usedSectors>=mibToSectors(spec.sizeMiB))
  if (existing) reused.push(existing.id); else missing.push(spec)
 }
 const minimum = mibToSectors(requirement.minimumGiB*1024)
 const recommended = mibToSectors(requirement.recommendedGiB*1024)
 const startAligned = (r: StorageRegion) => Math.ceil(r.startLba/ALIGNMENT_SECTORS)*ALIGNMENT_SECTORS
 const overhead = missing.reduce((n,s)=>n+mibToSectors(s.sizeMiB),0)
 const available = selected.kind==='partition' ? selected.sectorCount-selected.usedSectors : endLbaExclusive(selected)-startAligned(selected)-overhead
 if (available<minimum) return reject('insufficient-disk-space')
 if (disk.regions.filter(r=>r.kind==='partition').length+missing.length+(selected.kind==='unallocated'?1:0)>PARTITION_LIMIT[disk.style]) return reject('partition-limit-reached')
 const ids = new Set(topology.disks.flatMap(d=>[d.id,...d.regions.map(r=>r.id)]))
 const fresh = (kind:string,start:number) => { const base=`${disk.id}:${kind}:${start}`; let id=base; let i=0; while(ids.has(id)) id=`${base}:${++i}`; ids.add(id); return id }
 const created: string[]=[]
 const partition = (kind:VirtualPartition['partitionKind'],fileSystem:VirtualPartition['fileSystem'],startLba:number,sectorCount:number):VirtualPartition => { const id=fresh(kind,startLba); created.push(id); return {id,kind:'partition',partitionKind:kind,fileSystem,startLba,sectorCount,usedSectors:0} }
 const free = (startLba:number,sectorCount:number):UnallocatedRegion => ({id:fresh('free',startLba),kind:'unallocated',startLba,sectorCount})
 let regions=[...disk.regions]; let target:VirtualPartition
 if (selected.kind==='unallocated') {
  let cursor=startAligned(selected); const replacement:StorageRegion[]=[]
  if(cursor>selected.startLba) replacement.push(free(selected.startLba,cursor-selected.startLba))
  for(const spec of missing.filter(s=>s.kind!=='recovery')) { const p=partition(spec.kind,spec.fileSystem,cursor,mibToSectors(spec.sizeMiB)); replacement.push(p); cursor+=p.sectorCount }
  // Keep recovery start aligned even when the free region ends on a fractional MiB.
  const windowsSize=missing.some(s=>s.kind==='recovery')?Math.floor(available/ALIGNMENT_SECTORS)*ALIGNMENT_SECTORS:available
  if(windowsSize<minimum) return reject('insufficient-disk-space')
  target=partition('primary','ntfs',cursor,windowsSize); replacement.push(target); cursor+=windowsSize
  for(const spec of missing.filter(s=>s.kind==='recovery')) { const p=partition(spec.kind,spec.fileSystem,cursor,mibToSectors(spec.sizeMiB)); replacement.push(p); cursor+=p.sectorCount }
  if(cursor<endLbaExclusive(selected)) replacement.push(free(cursor,endLbaExclusive(selected)-cursor))
  regions.splice(regions.indexOf(selected),1,...replacement)
 } else {
  target=selected.fileSystem==='raw'?{...selected,fileSystem:'ntfs'}:selected
  regions[regions.indexOf(selected)]=target
  // Largest-first, deterministic backtracking across free extents (at most three auxiliaries).
  const ordered=[...missing].sort((a,b)=>b.sizeMiB-a.sizeMiB)
  type Placement={spec:AuxiliaryPartitionSpec;regionId:string;start:number;count:number}
  const extents=regions.filter((r):r is UnallocatedRegion=>r.kind==='unallocated')
  function plan(i:number, offsets:number[], placements:Placement[]):Placement[]|null {
   const spec=ordered[i]; if(!spec) return placements
   const count=mibToSectors(spec.sizeMiB)
   for(let j=0;j<extents.length;j++){ const r=extents[j]; const start=offsets[j]; if(!r || start===undefined || count>endLbaExclusive(r)-start) continue; const next=[...offsets]; next[j]=start+count; const result=plan(i+1,next,[...placements,{spec,regionId:r.id,start,count}]); if(result) return result }
   return null
  }
  const placements=plan(0,extents.map(startAligned),[])
  if(!placements) return reject('auxiliary-space-unavailable')
  regions=regions.flatMap(r=>{ const matches=placements.filter(p=>p.regionId===r.id); if(!matches.length) return [r]; const replacement:StorageRegion[]=[]; let cursor=r.startLba; for(const p of matches){if(p.start>cursor) replacement.push(free(cursor,p.start-cursor)); replacement.push(partition(p.spec.kind,p.spec.fileSystem,p.start,p.count)); cursor=p.start+p.count} if(cursor<endLbaExclusive(r)) replacement.push(free(cursor,endLbaExclusive(r)-cursor)); return replacement })
 }
 const candidate:StorageTopology={...topology,disks:topology.disks.map(d=>d===disk?{...disk,regions}:d)}
 if(validateStorageTopology(candidate).length) return reject('storage-integrity-failed')
 const availableSectors=target.sectorCount-target.usedSectors
 return {success:true,topology:candidate,target:{diskId:disk.id,partitionId:target.id},availableSectors,recommendedSatisfied:availableSectors>=recommended,createdPartitionIds:created,reusedAuxiliaryIds:reused}
}
