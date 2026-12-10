export type SetupErrorId =
  | 'upgrade-unavailable'
  | 'partition-provisioning-failed'
  | 'storage-integrity-failed'

export type SetupErrorCategory =
  | 'compatibility'
  | 'storage'

export type SetupErrorSeverity =
  | 'information'
  | 'warning'
  | 'error'

export type SetupErrorRecoveryAction =
  | 'back'

export type SetupErrorRecoveryDestination =
  | 'installation-type'
  | 'partition'

export interface SetupErrorLocalizationKeys {
  readonly title: string
  readonly subtitle: string
  readonly description: string
}

export interface SetupErrorRecovery {
  readonly action: SetupErrorRecoveryAction
  readonly destination: SetupErrorRecoveryDestination
}

export interface SetupErrorMetadata {
  readonly id: SetupErrorId
  readonly category: SetupErrorCategory
  readonly severity: SetupErrorSeverity
  readonly recoverable: boolean
  readonly localization: SetupErrorLocalizationKeys
  readonly recovery: SetupErrorRecovery
}