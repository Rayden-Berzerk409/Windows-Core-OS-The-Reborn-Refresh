import {useCallback,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react'
import {useSystemStore} from '../../../../core/state/system.store'
import {prepareInstallationStorage,validateStorageTopology} from '../../../../core/storage'
import {resolveStorageError} from '../../../../core/storage-errors'
import type {StorageErrorContext,StorageErrorId} from '../../../../core/storage-errors'
import type {SetupErrorId} from '../../../../core/setup-errors'
import type {StorageSelection} from '../../../../core/types/system.types'
import {getPartitionRows,getSelectedRow,getPartitionActions,type PartitionScreenAction,type PartitionScreenOperation} from '../../screens/PartitionScreen'
import {getProvisioningAuxiliaries,type PartitionDialogState,type PartitionDialogRequest} from '../../screens/PartitionScreen/dialogs'
import {storageTimings} from './setup-storage-timing'
const closed:PartitionDialogState={kind:'closed'}
const get=useSystemStore.getState
function snapshot(){const s=get();return {storage:s.setupStorage,edition:s.setupEdition,activation:s.setupActivation,installation:s.setupInstallation,phase:s.phase}}
function same(a:ReturnType<typeof snapshot>){const b=snapshot();return a.storage===b.storage&&a.edition===b.edition&&a.activation===b.activation&&a.installation===b.installation&&a.phase===b.phase}
// A controller-local external store: lifecycle cleanup can reset presentation
// synchronously without scheduling React state directly from a layout effect.
type Presentation = {
 dialog: PartitionDialogState
 pending: PartitionScreenOperation | null
 feedback: string | null
}
const initialPresentation: Presentation = {dialog:closed,pending:null,feedback:null}
function createPresentationStore(){
 let current = initialPresentation
 const listeners = new Set<()=>void>()
 function publish(next:Presentation){
  if(current.dialog===next.dialog&&current.pending===next.pending&&current.feedback===next.feedback)return
  current=next
  listeners.forEach(listener=>listener())
 }
 return {
  getSnapshot:()=>current,
  subscribe(listener:()=>void){listeners.add(listener);return ()=>{listeners.delete(listener)}},
  update(patch:Partial<Presentation>){publish({...current,...patch})},
  reset(){publish(initialPresentation)},
 }
}
export function useSetupStorageController(active:boolean,onReady:()=>void,onError:(id:SetupErrorId)=>void){
 const storage=useSystemStore(s=>s.setupStorage)
 const [presentation]=useState(createPresentationStore)
 const {dialog,pending,feedback}=useSyncExternalStore(presentation.subscribe,presentation.getSnapshot,presentation.getSnapshot)
 const destinationValid=useSystemStore(s=>s.validateSetupStorageDestination().valid)
 const lock=useRef(false), timer=useRef<number|null>(null), capture=useRef<ReturnType<typeof snapshot>|null>(null), dialogRef=useRef<PartitionDialogState>(closed)
 const lifecycleActive=useRef(false)
 function show(d:PartitionDialogState){dialogRef.current=d;presentation.update({dialog:d})}
 function setPending(pending:PartitionScreenOperation|null){presentation.update({pending})}
 function setFeedback(feedback:string|null){presentation.update({feedback})}
 const cancel=useCallback(()=>{
  if(timer.current!==null)window.clearTimeout(timer.current)
  timer.current=null;lock.current=false;capture.current=null;dialogRef.current=closed
  presentation.reset()
 },[presentation])
 useLayoutEffect(()=>{
  lifecycleActive.current=active
  if(!active){cancel();return}
  get().initializeSetupStorage()
  const unsubscribe=useSystemStore.subscribe(()=>{if(capture.current&&!same(capture.current))cancel()})
  return ()=>{lifecycleActive.current=false;unsubscribe();cancel()}
 },[active,cancel])
 function fail(error:StorageErrorId,context:StorageErrorContext){const r=resolveStorageError(error,context);if(!r)return;if(r.presentation==='setup-error')onError(r.setupErrorId);else if(r.presentation==='dialog')show({kind:'error',errorId:error});else setFeedback(r.messageKey)}
 function open(d:PartitionDialogState){capture.current=snapshot();setFeedback(null);show(d)}
 function run(kind:PartitionScreenOperation,commit:()=>void){if(lock.current||!active||!lifecycleActive.current)return;const saved=snapshot();capture.current=saved;lock.current=true;show(closed);setFeedback(null);setPending(kind);timer.current=window.setTimeout(()=>{if(capture.current!==saved)return;timer.current=null;if(!lifecycleActive.current||!same(saved)){cancel();return}capture.current=null;try{commit()}finally{lock.current=false;setPending(null)}},storageTimings[get().preferences.experienceMode][kind])}
 function provision(){run('provisioning',()=>{const result=get().confirmSetupStorageDestination();if(result.success)onReady();else fail(result.error,'provisioning')})}
 function next(){if(!active||!lifecycleActive.current||lock.current||dialogRef.current.kind!=='closed')return;const s=get(),st=s.setupStorage;if(st.status!=='ready'||!st.selection||!s.setupEdition.installationTarget)return;const d:PartitionDialogState={kind:'provisioning',target:st.selection,shellId:s.setupEdition.installationTarget};const candidate=prepareInstallationStorage(st.topology,{...st.selection,shellId:d.shellId});if(!candidate.success){fail(candidate.error,'provisioning');return}if(getProvisioningAuxiliaries(st.topology,d)?.length)open(d);else provision()}
 function action(kind:PartitionScreenAction){if(!active||!lifecycleActive.current||lock.current||dialogRef.current.kind!=='closed')return;const st=get().setupStorage;if(st.status!=='ready')return;const row=getSelectedRow(getPartitionRows(st.topology),st.selection);if(kind==='refresh'&&validateStorageTopology(st.topology).length){fail('storage-integrity-failed','refresh');return}if(!getPartitionActions(st.topology,row)[kind])return;if(kind==='reset'){open({kind:'reset'});return}if(kind==='refresh'){run('refresh',()=>{if(get().refreshSetupStorage())setFeedback('storage.feedback.refresh');else fail('storage-integrity-failed','refresh')});return}if(!row)return;open({kind:kind==='delete'&&row.region.kind==='partition'&&row.region.partitionKind!=='primary'?'reserved-delete':kind,target:row.selection})}
 function request(req:PartitionDialogRequest){const d=dialogRef.current;if(!active||!lifecycleActive.current||lock.current||!capture.current||!same(capture.current))return;const st=get().setupStorage;if(st.status!=='ready')return;if(req.kind==='reset-storage'&&d.kind==='reset'){capture.current=null;show(closed);get().reconstructSetupStorage();setFeedback('storage.feedback.reset');return}if(req.kind==='confirm-provisioning'&&d.kind==='provisioning'&&req.shellId===d.shellId&&req.target.diskId===d.target.diskId&&req.target.regionId===d.target.regionId){provision();return}if(req.kind!=='storage-operation'||!('target' in d)||d.kind==='provisioning')return;const op=req.operation;if(op.type!==(d.kind==='reserved-delete'?'delete':d.kind)||op.diskId!==d.target.diskId||op.regionId!==d.target.regionId||(d.kind==='reserved-delete'&&(op.type!=='delete'||!op.confirmedReserved)))return;run(op.type,()=>{const result=get().dispatchStorageOperation(op);if(result.success)setFeedback('storage.feedback.'+op.type);else fail(result.error,op.type)})}
 function select(selection:StorageSelection){if(active&&lifecycleActive.current&&!lock.current&&dialogRef.current.kind==='closed'){get().selectStorageRegion(selection);setFeedback(null)}}
 const topology=storage.status==='ready'?storage.topology:null
 const selection=storage.status==='ready'?storage.selection:null
 return {storage,topology,selection,dialog,pending,feedback,blocked:pending!==null||dialog.kind!=='closed',canNext:active&&destinationValid,action,request,select,next,cancel,integrityFailed:!!topology&&validateStorageTopology(topology).length>0}
}
