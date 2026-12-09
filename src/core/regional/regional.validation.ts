
import {
  supportedLanguages,
} from '../i18n'

import type {
  WCOSLanguage,
} from '../i18n'

import {
  supportedRegionalFormats,
  supportedKeyboardLayouts,
} from './regional.types'

import type {
  RegionalFormat,
  KeyboardLayout,
  RegionalPreferences,
} from './regional.types'

import {
  languageRegionalDefaults,
  regionalKeyboardDefaults,
} from './regional.defaults'

export function isSupportedLanguage(
  value: unknown,
): value is WCOSLanguage {
  return (
    typeof value === 'string' &&
    supportedLanguages.some(
      (language) => language === value,
    )
  )
}

export function isSupportedRegionalFormat(
  value: unknown,
): value is RegionalFormat {
  return (
    typeof value === 'string' &&
    supportedRegionalFormats.some(
      (format) => format === value,
    )
  )
}

export function isSupportedKeyboardLayout(
  value: unknown,
): value is KeyboardLayout {
  return (
    typeof value === 'string' &&
    supportedKeyboardLayouts.some(
      (layout) => layout === value,
    )
  )
}

export function isValidTimeZone(
  value: unknown,
): value is string {
  if (
    typeof value !== 'string' ||
    value.trim() === ''
  ) {
    return false
  }

  try {
    new Intl.DateTimeFormat('en', {
      timeZone: value,
    })

    return true
  } catch {
    return false
  }
}

export function validateRegionalPreferences(
  preferences: Partial<RegionalPreferences>,
  fallback: RegionalPreferences,
): RegionalPreferences {

  const displayLanguage =
    isSupportedLanguage(preferences.displayLanguage)
      ? preferences.displayLanguage
      : fallback.displayLanguage

  const validRegion =
    isSupportedRegionalFormat(
      preferences.regionalFormat,
    )

  const regionalFormat =
    validRegion
      ? preferences.regionalFormat as RegionalFormat
      : languageRegionalDefaults[
          displayLanguage
        ].regionalFormat

  const validKeyboard =
    isSupportedKeyboardLayout(
      preferences.keyboardLayout,
    )

  const keyboardLayout =
    validKeyboard
      ? preferences.keyboardLayout as KeyboardLayout
      : regionalKeyboardDefaults[regionalFormat]

  const timeZone =
    isValidTimeZone(preferences.timeZone)
      ? preferences.timeZone
      : fallback.timeZone

  return {
    displayLanguage,
    regionalFormat,
    keyboardLayout,
    timeZone,

    regionalFormatCustomized:
      validRegion &&
      preferences.regionalFormatCustomized === true,

    keyboardLayoutCustomized:
      validKeyboard &&
      preferences.keyboardLayoutCustomized === true,
  }
}
