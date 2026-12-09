import { useTranslation } from 'react-i18next'
import { SetupTextBox } from '../../../components/SetupControls'
import { formatStorageCapacity } from '../../../data/setup.storage-formatters'
import { mibToSectors } from '../../../../../core/storage'
import { getDialogTarget,parseCapacity } from './partition-dialog.validation'
import type { ActiveDialogProps } from './partition-dialog.types'
export function PartitionSizeDialog({props,raw,setRaw,maximum,submitted}:{props:ActiveDialogProps;raw:string;setRaw:(v:string)=>void;maximum:number;submitted:boolean}){
 const {t}=useTranslation('setup');const value=parseCapacity(raw,maximum);const fmt=(n:number)=>formatStorageCapacity(mibToSectors(n),props.regionalFormat);const row=getDialogTarget(props.topology,props.state)
 return <><div className="wcos-dialog-size"><SetupTextBox label={t(`storage.dialogs.${props.state.kind}.size`)} value={raw} onChange={setRaw} inputMode="numeric" autoFocus data-dialog-initial disabled={submitted} error={value===null?t('storage.dialogs.invalidSize',{maximum}):undefined}/><button type="button" className="wcos-dialog-max" disabled={maximum<1||submitted} onClick={()=>setRaw(String(maximum))}>{t('storage.dialogs.useMaximum')}</button></div><p>{t('storage.dialogs.maximum',{capacity:`${maximum} MB`})}</p>{value!==null&&<div aria-live="polite"><progress max={maximum} value={value}/><p>{t('storage.dialogs.requestedCapacity')}: {fmt(value)}</p><p>{t(props.state.kind==='create'?'storage.dialogs.remainingCapacity':'storage.dialogs.finalCapacity')}: {props.state.kind==='create'?fmt(maximum-value):formatStorageCapacity((row?.region.sectorCount??0)+mibToSectors(value),props.regionalFormat)}</p></div>}</>
}
