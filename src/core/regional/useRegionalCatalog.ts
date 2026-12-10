
import { useTranslation } from 'react-i18next'

import {
  languageCatalog,
  regionalFormatCatalog,
  keyboardLayoutCatalog,
} from './regional.catalog'

export function useRegionalCatalog() {
  const { t } = useTranslation('regional')

  const languageOptions =
    languageCatalog.map((entry) => ({
      value: entry.id,
      label: entry.nativeName,
    }))

  const regionalFormatOptions =
    regionalFormatCatalog.map((entry) => ({
      value: entry.id,
      label: t(entry.translationKey),
    }))

  const keyboardLayoutOptions =
    keyboardLayoutCatalog.map((entry) => ({
      value: entry.id,
      label: t(entry.translationKey),
    }))

  return {
    languageOptions,
    regionalFormatOptions,
    keyboardLayoutOptions,
  }
}
