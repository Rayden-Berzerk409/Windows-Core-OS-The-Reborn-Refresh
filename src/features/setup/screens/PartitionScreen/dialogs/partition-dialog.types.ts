import type { StorageOperation, StorageTopology, InstallationShellId } from '../../../../../core/storage'
import type { StorageErrorId } from '../../../../../core/storage-errors'
import type { StorageSelection } from '../../../../../core/types/system.types'
import type { RegionalFormat } from '../../../../../core/regional/regional.types'
export type PartitionDialogState = {kind:'closed'} | {kind:'create'|'extend'|'delete'|'format'|'reserved-delete';target:StorageSelection} | {kind:'reset'} | {kind:'error';errorId:StorageErrorId} | {kind:'provisioning';target:StorageSelection;shellId:InstallationShellId}
export type PartitionDialogRequest = {kind:'storage-operation';operation:StorageOperation} | {kind:'reset-storage'} | {kind:'confirm-provisioning';target:StorageSelection;shellId:InstallationShellId}
export interface PartitionOperationDialogsProps { state:PartitionDialogState; topology:StorageTopology|null; regionalFormat:RegionalFormat; reducedMotion?:boolean; onDismiss:()=>void; onRequest:(request:PartitionDialogRequest)=>void }
export type ActiveDialogProps = Omit<PartitionOperationDialogsProps,'state'> & {state:Exclude<PartitionDialogState,{kind:'closed'}>}
