
import type { WCOSLanguage } from '../i18n'

import type {
  RegionalFormat,
  KeyboardLayout,
} from './regional.types'

interface LanguageRegionalDefaults {
  regionalFormat: RegionalFormat
  keyboardLayout: KeyboardLayout
}

export const languageRegionalDefaults: Record<
  WCOSLanguage,
  LanguageRegionalDefaults
> = {
  es: {
    regionalFormat: 'es-CO',
    keyboardLayout: 'latam',
  },

  en: {
    regionalFormat: 'en-US',
    keyboardLayout: 'us',
  },

  'pt-BR': {
    regionalFormat: 'pt-BR',
    keyboardLayout: 'br-abnt2',
  },
}

export const regionalKeyboardDefaults: Record<
  RegionalFormat,
  KeyboardLayout
> = {
  'es-CO': 'latam',
  'es-ES': 'es',
  'es-MX': 'latam',
  'en-US': 'us',
  'en-GB': 'uk',
  'pt-BR': 'br-abnt2',
}
