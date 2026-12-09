import { useTranslation } from 'react-i18next'
import { getProvisioningAuxiliaries } from './partition-dialog.validation'
import { getStorageRegionTypeKey } from '../../../data/setup.storage-resources'
import { formatStorageCapacity } from '../../../data/setup.storage-formatters'
import type { ActiveDialogProps } from './partition-dialog.types'
export function PartitionFeedbackDialog(props:ActiveDialogProps){const {t}=useTranslation('setup');if(props.state.kind==='error')return <p>{t(`storage.errors.${props.state.errorId}`)}</p>;const rows=getProvisioningAuxiliaries(props.topology,props.state);return <><strong>{t('storage.dialogs.auxiliaryPartitions')}</strong><ul>{rows?.map(r=><li key={r.id}>{t(getStorageRegionTypeKey(r))} — {formatStorageCapacity(r.sectorCount,props.regionalFormat)}</li>)}</ul></>}
