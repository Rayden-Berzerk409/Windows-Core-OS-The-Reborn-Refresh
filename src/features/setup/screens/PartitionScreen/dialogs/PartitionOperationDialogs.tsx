import { useRef,useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SetupDialog } from '../../../components/SetupDialog'
import { PartitionSizeDialog } from './PartitionSizeDialog'
import { PartitionConfirmationDialog } from './PartitionConfirmationDialog'
import { PartitionProtectedDialog } from './PartitionProtectedDialog'
import { PartitionFeedbackDialog } from './PartitionFeedbackDialog'
import { buildDialogRequest,getMaximumMiB } from './partition-dialog.validation'
import { getDialogPresentation } from './partition-dialog.presentation'
import type { ActiveDialogProps,PartitionOperationDialogsProps } from './partition-dialog.types'
import './PartitionOperationDialogs.css'
export function PartitionOperationDialogs(props:PartitionOperationDialogsProps){if(props.state.kind==='closed')return null;return <ActiveDialog key={JSON.stringify(props.state)} {...props} state={props.state}/>}
function ActiveDialog(props:ActiveDialogProps){
 const {state,topology,onDismiss,onRequest,reducedMotion}=props;const {t}=useTranslation('setup');const {t:common}=useTranslation('common');const maximum=getMaximumMiB(topology,state);const [raw,setRaw]=useState(String(maximum));const [ack,setAck]=useState(false);const [submitted,setSubmitted]=useState(false);const sent=useRef(false)
 const sized=state.kind==='create'||state.kind==='extend';const protectedOp=state.kind==='reserved-delete'||state.kind==='reset';const error=state.kind==='error';const resource=state.kind==='reserved-delete'?'reserved':state.kind;const request=buildDialogRequest(topology,state,raw,ack);const target=getDialogPresentation(props)
 const confirm=()=>{if(sent.current)return;if(error){sent.current=true;onDismiss();return}if(!request)return;sent.current=true;setSubmitted(true);onRequest(request)}
 const label=error?common('actions.accept'):state.kind==='provisioning'?common('actions.continue'):t(`storage.actions.${sized?'apply':state.kind==='reserved-delete'?'delete':state.kind}`)
 return <SetupDialog open title={t(`storage.dialogs.${resource}.title`)} description={error?undefined:t(`storage.dialogs.${resource}.description`)} reducedMotion={reducedMotion} dismissible={!submitted} onDismiss={onDismiss} actions={<><button type="button" data-primary data-dialog-initial={error?true:undefined} disabled={submitted||(!error&&!request)} onClick={confirm}>{label}</button>{!error&&<button type="button" data-dialog-initial={!sized?true:undefined} disabled={submitted} onClick={onDismiss}>{t('storage.actions.cancel')}</button>}</>}>
 {target&&<div className="wcos-dialog-target"><strong>{target.name?t(target.name.key,target.name.values):''}</strong><span>{t(target.typeKey)} · {target.capacity}</span></div>}
 {sized&&<PartitionSizeDialog props={props} raw={raw} setRaw={setRaw} maximum={maximum} submitted={submitted}/>}
 {(state.kind==='delete'||state.kind==='format')&&<PartitionConfirmationDialog/>}
 {protectedOp&&<PartitionProtectedDialog ack={ack} setAck={setAck} submitted={submitted}/>}
 {(error||state.kind==='provisioning')&&<PartitionFeedbackDialog {...props}/>}
 </SetupDialog>
}
