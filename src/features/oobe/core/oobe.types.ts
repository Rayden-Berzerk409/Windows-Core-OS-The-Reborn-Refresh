
import type {
  RegionalFormat,
  KeyboardLayout,
} from '../../../core/regional'

import type {
  AccountIdentity,
  OnlineAccountKind,
} from '../../../core/account'

import type {
  WCOSLanguage,
} from '../../../core/i18n'

/* ========================================
   WCOS Out-of-Box Experience
   Type Definitions
   ======================================== */

export type OOBEScreenId =
  | 'region'
  | 'keyboard'
  | 'additional-keyboard'
  | 'network'
  | 'updates'
  | 'device-name'
  | 'usage-type'
  | 'feature-updates'
  | 'account-benefits'
  | 'account-email'
  | 'account-password'
  | 'pin-intro'
  | 'pin-setup'
  | 'local-account'
  | 'local-password'
  | 'privacy'
  | 'optional-steps'
  | 'restore-welcome'
  | 'restore-device'
  | 'restore-confirm'
  | 'personalization'
  | 'phone-link'
  | 'onedrive'
  | 'edge-data'
  | 'microsoft-365'
  | 'game-pass'
  | 'final-updates'
  | 'checkpoint'

export type OOBEStatus =
  | 'idle'
  | 'active'
  | 'completed'

export interface OOBEConfiguration {
  displayLanguage: WCOSLanguage
  regionalFormat: RegionalFormat
  keyboardLayout: KeyboardLayout
  additionalKeyboardLayouts: KeyboardLayout[]
  timeZone: string
  regionalFormatCustomized: boolean
  keyboardLayoutCustomized: boolean
}

/* Answers given before the account exists. */
export interface OOBEAccountDraft {
  kind: OnlineAccountKind
  identity: AccountIdentity
  localName: string
}

export const usageInterestIds = [
  'entertainment',
  'gaming',
  'school',
  'creativity',
  'business',
  'family',
] as const

export type UsageInterestId = typeof usageInterestIds[number]

/* Answers of the services offered after the account exists. */
export interface OOBEServiceChoices {
  // Position in the simulated backup list; null is a new device.
  readonly backup: number | null
  readonly interests: readonly UsageInterestId[]
  readonly phoneLinked: boolean
  readonly oneDriveBackup: boolean
  readonly edgeImport: boolean
}

/* Steps of a personal computer. Other shells only offer them. */
export const optionalStepIds = [
  'restore',
  'personalization',
  'phone-link',
  'edge-data',
  'game-pass',
] as const

export type OptionalStepId = typeof optionalStepIds[number]

export interface OOBESession {
  /* Null walks through every step, as Windows 10X does. */
  optionalSteps: readonly OptionalStepId[] | null
  /* The visitor continued without internet. BypassNRO only
     makes that choice available. */
  offline: boolean
  account: OOBEAccountDraft
  services: OOBEServiceChoices
  status: OOBEStatus
  currentScreen: OOBEScreenId
  history: OOBEScreenId[]
  configuration: OOBEConfiguration
}
