import { useTranslation } from 'react-i18next'
import { getStorageRegionNameResource,getStorageRegionTypeKey,storageMediumResourceKeys,partitionStyleResourceKeys } from '../../data/setup.storage-resources'
import { formatStorageCapacity } from '../../data/setup.storage-formatters'
import { getAllocationSegments } from './partition-screen.presentation'
import type { PartitionRow, PartitionScreenProps } from './partition-screen.types'
export default function StorageAllocationMap({selected,regionalFormat,disabled,onSelectionChange}:{selected:PartitionRow;regionalFormat:PartitionScreenProps['regionalFormat'];disabled:boolean;onSelectionChange:PartitionScreenProps['onSelectionChange']}) {
 const {t}=useTranslation('setup');const disk=selected.disk;const segments=getAllocationSegments(disk)
 const name=(id:string)=>{const r=getStorageRegionNameResource(disk,id);return r?t(r.key,r.values):t('storage.regions.reserved')}
 const choose=(id:string)=>{if(!disabled)onSelectionChange({diskId:disk.id,regionId:id})}
 return <section className="wcos-partition-map" aria-label={t('storage.accessibility.storageMap',{disk:disk.number})}>
 <div className="wcos-partition-map-heading">{t('storage.regions.drive',{disk:disk.number})} · {t(partitionStyleResourceKeys[disk.style])} · {t(storageMediumResourceKeys[disk.medium])} · {formatStorageCapacity(disk.sectorCount,regionalFormat)} · {t(disk.online?'storage.status.online':'storage.status.offline')}{disk.readOnly?` · ${t('storage.status.readOnly')}`:''}</div>
 <div className="wcos-partition-track" aria-hidden="true">{segments.map(({region,startPercent,widthPercent})=><div key={region.id} className="wcos-partition-segment" data-kind={region.kind==='partition'?region.partitionKind:region.kind} data-selected={region.id===selected.region.id} style={{left:`${startPercent}%`,width:`${widthPercent}%`}} title={`${name(region.id)} — ${formatStorageCapacity(region.sectorCount,regionalFormat)}`} onClick={()=>{if(region.kind!=='reserved')choose(region.id)}}/>)}</div>
 <div className="wcos-partition-legend">{segments.map(({region})=>region.kind==='reserved'?null:<button key={region.id} type="button" tabIndex={-1} disabled={disabled} aria-pressed={region.id===selected.region.id} onClick={()=>choose(region.id)} className="wcos-partition-legend-item"><span className="wcos-partition-swatch" data-kind={region.kind==='partition'?region.partitionKind:region.kind}/><span>{name(region.id)} · {t(getStorageRegionTypeKey(region))} · {formatStorageCapacity(region.sectorCount,regionalFormat)}</span></button>)}</div>
 </section>
}
