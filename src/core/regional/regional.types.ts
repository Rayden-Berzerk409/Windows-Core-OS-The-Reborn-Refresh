
import type { WCOSLanguage } from '../i18n'

/* ========================================
   WCOS Language & Regional Services
   Type Definitions
   ======================================== */

export const supportedRegionalFormats = [
  'es-CO',
  'es-ES',
  'es-MX',
  'en-US',
  'en-GB',
  'pt-BR',
] as const

export type RegionalFormat =
  (typeof supportedRegionalFormats)[number]

export const supportedKeyboardLayouts = [
  'latam',
  'es',
  'us',
  'us-intl',
  'uk',
  'br-abnt2',
] as const

export type KeyboardLayout =
  (typeof supportedKeyboardLayouts)[number]

export interface RegionalPreferences {
  displayLanguage: WCOSLanguage

  regionalFormat: RegionalFormat

  keyboardLayout: KeyboardLayout

  timeZone: string

  regionalFormatCustomized: boolean

  keyboardLayoutCustomized: boolean
}
