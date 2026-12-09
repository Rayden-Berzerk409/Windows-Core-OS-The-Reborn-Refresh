import { getStorageRegionNameResource,getStorageRegionTypeKey } from '../../../data/setup.storage-resources'
import { formatStorageCapacity } from '../../../data/setup.storage-formatters'
import { getDialogTarget } from './partition-dialog.validation'
import type { ActiveDialogProps } from './partition-dialog.types'
export function getDialogPresentation({topology,state,regionalFormat}:ActiveDialogProps){const row=getDialogTarget(topology,state);if(!row)return null;return {name:getStorageRegionNameResource(row.disk,row.region.id),typeKey:getStorageRegionTypeKey(row.region),capacity:formatStorageCapacity(row.region.sectorCount,regionalFormat)}}
