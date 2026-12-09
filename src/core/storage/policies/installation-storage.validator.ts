import type { StorageTopology } from '../storage.types'
import type { InstallationStorageRequest, InstallationStorageError } from './storage-policy.types'
import { prepareInstallationStorage } from './installation-provisioning'
export type InstallationStorageValidation = {readonly valid:false;readonly error:InstallationStorageError} | {readonly valid:true;readonly availableSectors:number;readonly recommendedSatisfied:boolean}
export function validateInstallationStorage(topology:StorageTopology,request:InstallationStorageRequest):InstallationStorageValidation { const result=prepareInstallationStorage(topology,request); return result.success?{valid:true,availableSectors:result.availableSectors,recommendedSatisfied:result.recommendedSatisfied}:{valid:false,error:result.error} }
