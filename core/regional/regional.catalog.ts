
import type { WCOSLanguage } from '../i18n'

import type {
  RegionalFormat,
  KeyboardLayout,
} from './regional.types'

/* ========================================
   WCOS Regional Configuration Catalog
   ======================================== */

export interface LanguageCatalogEntry {
  id: WCOSLanguage
  nativeName: string
  direction: 'ltr' | 'rtl'
}

export interface RegionalFormatCatalogEntry {
  id: RegionalFormat
  languageTag: string
  regionCode: string
  currency: string
  translationKey: string
}

export interface KeyboardLayoutCatalogEntry {
  id: KeyboardLayout
  translationKey: string
}

/* DISPLAY LANGUAGES */

export const languageCatalog = [
  {
    id: 'es',
    nativeName: 'Español',
    direction: 'ltr',
  },
  {
    id: 'en',
    nativeName: 'English',
    direction: 'ltr',
  },
  {
    id: 'pt-BR',
    nativeName: 'Português (Brasil)',
    direction: 'ltr',
  },
] as const satisfies readonly LanguageCatalogEntry[]

/* REGIONAL FORMATS */

export const regionalFormatCatalog = [
  {
    id: 'es-CO',
    languageTag: 'es-CO',
    regionCode: 'CO',
    currency: 'COP',
    translationKey: 'regional:formats.es-CO',
  },
  {
    id: 'es-ES',
    languageTag: 'es-ES',
    regionCode: 'ES',
    currency: 'EUR',
    translationKey: 'regional:formats.es-ES',
  },
  {
    id: 'es-MX',
    languageTag: 'es-MX',
    regionCode: 'MX',
    currency: 'MXN',
    translationKey: 'regional:formats.es-MX',
  },
  {
    id: 'en-US',
    languageTag: 'en-US',
    regionCode: 'US',
    currency: 'USD',
    translationKey: 'regional:formats.en-US',
  },
  {
    id: 'en-GB',
    languageTag: 'en-GB',
    regionCode: 'GB',
    currency: 'GBP',
    translationKey: 'regional:formats.en-GB',
  },
  {
    id: 'pt-BR',
    languageTag: 'pt-BR',
    regionCode: 'BR',
    currency: 'BRL',
    translationKey: 'regional:formats.pt-BR',
  },
] as const satisfies readonly RegionalFormatCatalogEntry[]

/* KEYBOARD LAYOUTS */

export const keyboardLayoutCatalog = [
  {
    id: 'latam',
    translationKey: 'regional:keyboards.latam',
  },
  {
    id: 'es',
    translationKey: 'regional:keyboards.es',
  },
  {
    id: 'us',
    translationKey: 'regional:keyboards.us',
  },
  {
    id: 'us-intl',
    translationKey: 'regional:keyboards.us-intl',
  },
  {
    id: 'uk',
    translationKey: 'regional:keyboards.uk',
  },
  {
    id: 'br-abnt2',
    translationKey: 'regional:keyboards.br-abnt2',
  },
] as const satisfies readonly KeyboardLayoutCatalogEntry[]
