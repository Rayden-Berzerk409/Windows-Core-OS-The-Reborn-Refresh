
import { resolveLanguage } from '../i18n'

import {
  supportedRegionalFormats,
} from './regional.types'

import type {
  RegionalPreferences,
  RegionalFormat,
} from './regional.types'

import {
  languageRegionalDefaults,
  regionalKeyboardDefaults,
} from './regional.defaults'

/* ========================================
   WCOS Regional Preferences Resolver
   ======================================== */

export function resolveRegionalFormat(
  locale: string
): RegionalFormat | undefined {
  const normalized = locale.toLowerCase()

  return supportedRegionalFormats.find(
    (format) =>
      format.toLowerCase() === normalized
  )
}

export function detectRegionalPreferences():
  RegionalPreferences {

  const browserLanguages =
    typeof navigator !== 'undefined'
      ? navigator.languages?.length
        ? navigator.languages
        : [navigator.language]
      : []

  let displayLanguage:
    RegionalPreferences['displayLanguage'] = 'en'

  let detectedLocale: string | undefined

  for (const locale of browserLanguages) {
    const supported = resolveLanguage(locale)

    if (supported) {
      displayLanguage = supported
      detectedLocale = locale
      break
    }
  }

  const defaults =
    languageRegionalDefaults[displayLanguage]

  const regionalFormat =
    (
      detectedLocale
        ? resolveRegionalFormat(detectedLocale)
        : undefined
    ) ?? defaults.regionalFormat

  const keyboardLayout =
    regionalKeyboardDefaults[regionalFormat]

  const timeZone =
    Intl.DateTimeFormat()
      .resolvedOptions()
      .timeZone || 'UTC'

  return {
    displayLanguage,
    regionalFormat,
    keyboardLayout,
    timeZone,

    regionalFormatCustomized: false,
    keyboardLayoutCustomized: false,
  }
}
