import { useTranslation } from 'react-i18next'
import { CheckmarkCircle24Regular, Warning24Regular } from '@fluentui/react-icons'
import { SetupProgressBar } from '../../components/SetupControls'
import { storageErrorCatalog } from '../../../../core/storage-errors'
import { editionStorageCatalog,mibToSectors } from '../../../../core/storage'
import { formatStorageCapacity } from '../../data/setup.storage-formatters'
import type { PartitionValidationPresentation,PartitionScreenProps } from './partition-screen.types'
export default function StorageValidationStatus({validation,pendingOperation,regionalFormat,shellId,reducedMotion}:{validation:PartitionValidationPresentation;pendingOperation:PartitionScreenProps['pendingOperation'];regionalFormat:PartitionScreenProps['regionalFormat'];shellId:PartitionScreenProps['shellId'];reducedMotion:boolean}) {
 const {t}=useTranslation('setup');const label=pendingOperation?t(`storage.status.${pendingOperation}`):''
 return <div className="wcos-partition-status" role="status" aria-live="polite">{pendingOperation?<SetupProgressBar mode="indeterminate" status="normal" label={label} ariaLabel={label} thickness={4} reducedMotion={reducedMotion}/>:<><div className="wcos-partition-status-line">{validation.valid?<CheckmarkCircle24Regular aria-hidden="true"/>:<Warning24Regular aria-hidden="true"/>}<span>{validation.valid?t('storage.status.ready'):t(storageErrorCatalog[validation.error].messageKey)}</span></div>{validation.valid&&!validation.recommendedSatisfied&&<div>{t('storage.status.recommended',{capacity:formatStorageCapacity(mibToSectors(editionStorageCatalog[shellId].recommendedGiB*1024),regionalFormat)})}</div>}{!validation.valid&&validation.error==='storage-integrity-failed'&&<div>{t('storage.accessibility.storageLocked')}</div>}</>}</div>
}
