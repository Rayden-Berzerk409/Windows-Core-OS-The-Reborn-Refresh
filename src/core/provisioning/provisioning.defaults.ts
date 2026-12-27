
import type {
  OOBEProvisioningPolicy,
} from './provisioning.types'

/* ========================================
   WCOS Provisioning Policy
   Default Configuration
   ======================================== */

export const defaultOOBEProvisioningPolicy:
  OOBEProvisioningPolicy = Object.freeze({
    mode: 'undetermined',
    bypassNROEnabled: false,
    offlineActivationSource: null,
  })
