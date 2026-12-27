
/* ========================================
   WCOS Provisioning Policy
   Type Definitions
   ======================================== */

export type OOBEProvisioningMode =
  | 'undetermined'
  | 'online'
  | 'offline'

export type OOBEOfflineActivationSource =
  | 'express'
  | 'bypass-nro'

export type OOBEProvisioningPolicy =
  | {
      readonly mode: 'undetermined'
      readonly bypassNROEnabled: false
      readonly offlineActivationSource: null
    }
  | {
      readonly mode: 'online'
      readonly bypassNROEnabled: false
      readonly offlineActivationSource: null
    }
  | {
      readonly mode: 'offline'
      readonly bypassNROEnabled: false
      readonly offlineActivationSource: 'express'
    }
  | {
      readonly mode: 'offline'
      readonly bypassNROEnabled: true
      readonly offlineActivationSource: 'bypass-nro'
    }
