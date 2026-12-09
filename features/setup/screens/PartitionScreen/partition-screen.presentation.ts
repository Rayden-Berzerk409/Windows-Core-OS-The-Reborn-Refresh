import { validateInstallationStorage } from '../../../../core/storage'
import type { StorageTopology, VirtualDisk, InstallationShellId } from '../../../../core/storage'
import type { StorageSelection } from '../../../../core/types/system.types'
import { resolveStorageRecovery } from '../../../../core/storage-errors'
import type { PartitionRow, PartitionValidationPresentation } from './partition-screen.types'
export function getPartitionRows(topology: StorageTopology | null): PartitionRow[] {
  if (resolveStorageRecovery(topology).status !== 'valid' || !topology) return []
  return [...topology.disks].sort((a,b)=>a.number-b.number).flatMap(disk => [...disk.regions].sort((a,b)=>a.startLba-b.startLba).flatMap(region => region.kind === 'reserved' ? [] : [{id:JSON.stringify([disk.id,region.id]),disk,region,selection:{diskId:disk.id,regionId:region.id}}]))
}
export function getSelectedRow(rows: readonly PartitionRow[], selection: StorageSelection | null) {
  return rows.find(row=>row.selection.diskId===selection?.diskId && row.selection.regionId===selection?.regionId) ?? null
}
export function getRegionFreeSectors(region: PartitionRow['region']): number {
  return region.kind === 'unallocated' ? region.sectorCount : region.fileSystem === 'none' ? 0 : region.sectorCount-region.usedSectors
}
export function getAllocationSegments(disk: VirtualDisk) {
  return [...disk.regions].sort((a,b)=>a.startLba-b.startLba).map(region=>({region,startPercent:region.startLba/disk.sectorCount*100,widthPercent:region.sectorCount/disk.sectorCount*100}))
}
export function getPartitionValidation(topology: StorageTopology|null, selection: StorageSelection|null, shellId: InstallationShellId): PartitionValidationPresentation {
  const recovery=resolveStorageRecovery(topology)
  if (!topology) return {valid:false,error:'storage-session-unavailable'}
  if (!recovery.operationsAllowed) return {valid:false,error:'storage-integrity-failed'}
  if (!selection) return {valid:false,error:'storage-selection-required'}
  return validateInstallationStorage(topology,{...selection,shellId})
}
