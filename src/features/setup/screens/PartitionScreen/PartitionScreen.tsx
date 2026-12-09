import { useMemo } from 'react'
import PartitionSelectionList from './PartitionSelectionList'
import StorageAllocationMap from './StorageAllocationMap'
import PartitionActionBar from './PartitionActionBar'
import StorageValidationStatus from './StorageValidationStatus'
import { getPartitionRows,getSelectedRow,getPartitionValidation } from './partition-screen.presentation'
import { getPartitionActions } from './partition-screen.actions'
import { resolveStorageRecovery } from '../../../../core/storage-errors'
import type { PartitionScreenProps } from './partition-screen.types'
import './PartitionScreen.css'
export default function PartitionScreen({topology,selection,regionalFormat,shellId,pendingOperation,disabled=false,reducedMotion=false,onSelectionChange,onActionRequest}:PartitionScreenProps) {
 const rows=useMemo(()=>getPartitionRows(topology),[topology]);const selected=getSelectedRow(rows,selection)
 const blocked=disabled||pendingOperation!==null;const selectionDisabled=blocked||!resolveStorageRecovery(topology).operationsAllowed
 const validation=useMemo(()=>getPartitionValidation(topology,selection,shellId),[topology,selection,shellId]);const availability=useMemo(()=>getPartitionActions(topology,selected,blocked),[topology,selected,blocked])
 return <div className="wcos-partition-screen" aria-busy={pendingOperation!==null} data-reduced-motion={reducedMotion}><PartitionSelectionList rows={rows} selected={selected} regionalFormat={regionalFormat} disabled={selectionDisabled} onSelectionChange={onSelectionChange}/>{selected&&<StorageAllocationMap selected={selected} regionalFormat={regionalFormat} disabled={selectionDisabled} onSelectionChange={onSelectionChange}/>}<PartitionActionBar availability={availability} onActionRequest={onActionRequest}/><StorageValidationStatus validation={validation} pendingOperation={pendingOperation} regionalFormat={regionalFormat} shellId={shellId} reducedMotion={reducedMotion}/></div>
}
