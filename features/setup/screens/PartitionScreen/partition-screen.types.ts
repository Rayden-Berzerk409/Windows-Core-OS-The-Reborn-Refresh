import type { StorageTopology, VirtualDisk, StorageRegion, InstallationShellId, InstallationStorageValidation } from '../../../../core/storage'
import type { StorageSelection } from '../../../../core/types/system.types'
import type { RegionalFormat } from '../../../../core/regional/regional.types'
export type PartitionScreenAction = 'refresh' | 'create' | 'delete' | 'format' | 'extend' | 'reset'
export type PartitionScreenOperation = Exclude<PartitionScreenAction, 'reset'> | 'provisioning'
export interface PartitionScreenProps {
  topology: StorageTopology | null
  selection: StorageSelection | null
  regionalFormat: RegionalFormat
  shellId: InstallationShellId
  pendingOperation: PartitionScreenOperation | null
  disabled?: boolean
  reducedMotion?: boolean
  onSelectionChange: (selection: StorageSelection) => void
  onActionRequest: (action: PartitionScreenAction) => void
}
export interface PartitionRow { id: string; disk: VirtualDisk; region: Exclude<StorageRegion, {kind:'reserved'}>; selection: StorageSelection }
export type PartitionValidationPresentation = InstallationStorageValidation | {valid:false; error:'storage-selection-required'|'storage-session-unavailable'}
