import { executeStorageOperation, prepareInstallationStorage, validateStorageTopology, sectorsToMiB, endLbaExclusive } from '../../../../../core/storage'
import type { StorageTopology, StorageOperation } from '../../../../../core/storage'
import type { PartitionDialogState, PartitionDialogRequest } from './partition-dialog.types'
export function getDialogTarget(topology:StorageTopology|null,state:PartitionDialogState){
 if(!topology || !('target' in state) || validateStorageTopology(topology).length) return null
 const disk=topology.disks.find(d=>d.id===state.target.diskId); const region=disk?.regions.find(r=>r.id===state.target.regionId)
 return disk && region && region.kind!=='reserved'?{disk,region}:null
}
export function getMaximumMiB(topology:StorageTopology|null,state:PartitionDialogState):number {
 const row=getDialogTarget(topology,state); if(!row||!topology||!(state.kind==='create'||state.kind==='extend'))return 0
 const {disk,region}=row
 const free=state.kind==='create'&&region.kind==='unallocated'?region:state.kind==='extend'&&region.kind==='partition'?disk.regions.find(r=>r.kind==='unallocated'&&r.startLba===endLbaExclusive(region)):undefined
 if(!free)return 0
 const maximum=Math.floor(sectorsToMiB(free.sectorCount)); if(maximum<1)return 0
 return executeStorageOperation(topology,{type:state.kind,diskId:disk.id,regionId:region.id,sizeMiB:maximum}).success?maximum:0
}
export function parseCapacity(raw:string,maximum:number):number|null {if(!/^[0-9]+$/.test(raw))return null; const n=Number(raw); return Number.isSafeInteger(n)&&n>=1&&n<=maximum?n:null}
export function getProvisioningAuxiliaries(topology:StorageTopology|null,state:PartitionDialogState){
 if(!topology||state.kind!=='provisioning')return null
 const result=prepareInstallationStorage(topology,{...state.target,shellId:state.shellId}); if(!result.success)return null
 const disk=result.topology.disks.find(d=>d.id===result.target.diskId)
 return disk?.regions.filter(r=>r.kind==='partition'&&r.partitionKind!=='primary'&&result.createdPartitionIds.includes(r.id))??[]
}
export function buildDialogRequest(topology:StorageTopology|null,state:PartitionDialogState,raw='',ack=false):PartitionDialogRequest|null {
 if(state.kind==='reset')return ack&&topology?{kind:'reset-storage'}:null
 if(state.kind==='provisioning')return getProvisioningAuxiliaries(topology,state)?.length?{kind:'confirm-provisioning',target:{...state.target},shellId:state.shellId}:null
 const row=getDialogTarget(topology,state); if(!row||!topology||!('target' in state))return null
 const {region}=row; let operation:StorageOperation
 if(state.kind==='create'||state.kind==='extend'){const sizeMiB=parseCapacity(raw,getMaximumMiB(topology,state));if(sizeMiB===null)return null;operation={type:state.kind,...state.target,sizeMiB}}
 else if(state.kind==='reserved-delete'){if(!ack||region.kind!=='partition'||region.partitionKind==='primary')return null;operation={type:'delete',...state.target,confirmedReserved:true}}
 else if(state.kind==='delete'||state.kind==='format'){if(region.kind!=='partition'||region.partitionKind!=='primary')return null;operation={type:state.kind,...state.target}}
 else return null
 return executeStorageOperation(topology,operation).success?{kind:'storage-operation',operation}:null
}
