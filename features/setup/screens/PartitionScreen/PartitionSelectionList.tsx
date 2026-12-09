import { useTranslation } from 'react-i18next'
import { SetupSelectionList } from '../../components/SetupControls'
import { getStorageRegionNameResource,getStorageRegionTypeKey } from '../../data/setup.storage-resources'
import { formatStorageCapacity } from '../../data/setup.storage-formatters'
import { getRegionFreeSectors } from './partition-screen.presentation'
import type { PartitionRow, PartitionScreenProps } from './partition-screen.types'
export default function PartitionSelectionList({rows,selected,regionalFormat,disabled,onSelectionChange}: {rows:readonly PartitionRow[];selected:PartitionRow|null;regionalFormat:PartitionScreenProps['regionalFormat'];disabled:boolean;onSelectionChange:PartitionScreenProps['onSelectionChange']}) {
 const {t}=useTranslation('setup')
 return <div className="wcos-partition-table-scroll"><div className="wcos-partition-table-inner"><SetupSelectionList label={t('storage.accessibility.partitionList')} columns={['name','total','free','type'].map((key,i)=>({key,label:t(`storage.columns.${key}`),width:i===0?'minmax(0, 2.3fr)':'minmax(0, 1fr)'}))} items={rows.map(row=>{const name=getStorageRegionNameResource(row.disk,row.region.id);return {id:row.id,cells:{name:name?t(name.key,name.values):'',total:formatStorageCapacity(row.region.sectorCount,regionalFormat),free:formatStorageCapacity(getRegionFreeSectors(row.region),regionalFormat),type:t(getStorageRegionTypeKey(row.region))}}})} value={selected?.id??''} onChange={id=>{const row=rows.find(r=>r.id===id);if(row&&!disabled)onSelectionChange(row.selection)}} disabled={disabled} showDescription={false} maxHeight={220} emptyMessage={t('storage.status.empty')}/></div></div>
}
