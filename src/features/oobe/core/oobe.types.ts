
import type {
  RegionalFormat,
  KeyboardLayout,
} from '../../../core/regional'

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
  | 'regional-complete'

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

export interface OOBESession {
  status: OOBEStatus
  currentScreen: OOBEScreenId
  history: OOBEScreenId[]
  configuration: OOBEConfiguration
}
