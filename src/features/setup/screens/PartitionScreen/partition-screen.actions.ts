import { executeStorageOperation } from '../../../../core/storage'
import type { StorageTopology } from '../../../../core/storage'
import { resolveStorageRecovery } from '../../../../core/storage-errors'
import type { PartitionRow, PartitionScreenAction } from './partition-screen.types'
export function getPartitionActions(topology: StorageTopology|null, row: PartitionRow|null, blocked=false): Record<PartitionScreenAction,boolean> {
  const recovery=resolveStorageRecovery(topology)
  const result={refresh:false,create:false,delete:false,format:false,extend:false,reset:false}
  if (blocked) return result
  result.reset=recovery.explicitResetRequired
  if (!topology || !recovery.operationsAllowed) return result
  result.refresh=true
  if (!row) return result
  const target={diskId:row.disk.id,regionId:row.region.id}
  result.create=executeStorageOperation(topology,{...target,type:'create',sizeMiB:1}).success
  result.delete=executeStorageOperation(topology,{...target,type:'delete',confirmedReserved:true}).success
  result.format=executeStorageOperation(topology,{...target,type:'format'}).success
  result.extend=executeStorageOperation(topology,{...target,type:'extend',sizeMiB:1}).success
  return result
}
