import {useTranslation} from 'react-i18next'
import type {ConfirmedStorageDestination} from '../../../../core/types/system.types'
import type {StorageTopology} from '../../../../core/storage'
import type {RegionalFormat} from '../../../../core/regional/regional.types'
import {formatStorageCapacity} from '../../data/setup.storage-formatters'
import {getStorageRegionNameResource} from '../../data/setup.storage-resources'
import {getShellMetadata} from '../../../../core/shells/shell.catalog'
export function InstallationReadyScreen({destination,topology,regionalFormat}:{destination:ConfirmedStorageDestination;topology:StorageTopology|null;regionalFormat:RegionalFormat}){const {t}=useTranslation('setup');const disk=topology?.disks.find(d=>d.id===destination.target.diskId);const region=disk?.regions.find(r=>r.id===destination.target.partitionId);if(!disk||!region||region.kind!=='partition')return null;const name=getStorageRegionNameResource(disk,region.id);return <section aria-label={t('storage.ready.title')}><p>{getShellMetadata(destination.shellId).name}</p><p>{name?t(name.key,name.values):region.id}</p><p>NTFS · {formatStorageCapacity(region.sectorCount,regionalFormat)}</p><p role="status">{t('storage.ready.description')}</p></section>}
