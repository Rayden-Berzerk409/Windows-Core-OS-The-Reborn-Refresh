
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import esCommon from './locales/es/common.json'
import enCommon from './locales/en/common.json'
import ptBRCommon from './locales/pt-BR/common.json'
import esSetup from './locales/es/setup.json'
import enSetup from './locales/en/setup.json'
import ptBRSetup from './locales/pt-BR/setup.json'
import esRegional from './locales/es/regional.json'
import enRegional from './locales/en/regional.json'
import ptBRRegional from './locales/pt-BR/regional.json'
import esShells from './locales/es/shells.json'
import enShells from './locales/en/shells.json'
import ptBRShells from './locales/pt-BR/shells.json'

import esExperience from './locales/es/experience.json'
import enExperience from './locales/en/experience.json'
import ptBRExperience from './locales/pt-BR/experience.json'
import esOOBE from './locales/es/oobe.json'
import enOOBE from './locales/en/oobe.json'
import ptBROOBE from './locales/pt-BR/oobe.json'
import esDesktop from './locales/es/desktop.json'
import enDesktop from './locales/en/desktop.json'
import ptBRDesktop from './locales/pt-BR/desktop.json'
import esAruba from './locales/es/aruba.json'
import esKiosk from './locales/es/kiosk.json'
import esOasis from './locales/es/oasis.json'
import esRecovery from './locales/es/recovery.json'
import esEnding from './locales/es/ending.json'
import esScarlett from './locales/es/scarlett.json'
import enAruba from './locales/en/aruba.json'
import enKiosk from './locales/en/kiosk.json'
import enOasis from './locales/en/oasis.json'
import enRecovery from './locales/en/recovery.json'
import enEnding from './locales/en/ending.json'
import enScarlett from './locales/en/scarlett.json'
import ptBRAruba from './locales/pt-BR/aruba.json'
import ptBRKiosk from './locales/pt-BR/kiosk.json'
import ptBROasis from './locales/pt-BR/oasis.json'
import ptBRRecovery from './locales/pt-BR/recovery.json'
import ptBREnding from './locales/pt-BR/ending.json'
import ptBRScarlett from './locales/pt-BR/scarlett.json'

export const supportedLanguages = [
  'es',
  'en',
  'pt-BR',
] as const

export type WCOSLanguage =
  (typeof supportedLanguages)[number]

export function resolveLanguage(
  locale: string
): WCOSLanguage | undefined {
  const normalized = locale.toLowerCase()
  const base = normalized.split('-')[0]

  switch (base) {
    case 'es':
      return 'es'

    case 'en':
      return 'en'

    case 'pt':
      return 'pt-BR'

    default:
      return undefined
  }
}

function detectInitialLanguage(): WCOSLanguage {
  if (typeof navigator !== 'undefined') {
    const preferredLanguages =
      navigator.languages?.length
        ? navigator.languages
        : [navigator.language]

    for (const locale of preferredLanguages) {
      const supported = resolveLanguage(locale)

      if (supported) {
        return supported
      }
    }
  }

  return 'en'
}

export const i18nReady = i18n
  .use(initReactI18next)
  .init({
    resources: {
  es: {
    common: esCommon,
    setup: esSetup,
    regional: esRegional,
    shells: esShells,
    experience: esExperience,
    oobe: esOOBE,
    desktop: esDesktop,
    aruba: esAruba,
    scarlett: esScarlett,
    kiosk: esKiosk,
    oasis: esOasis,
    recovery: esRecovery,
    ending: esEnding,
  },

  en: {
    common: enCommon,
    setup: enSetup,
    regional: enRegional,
    shells: enShells,
    experience: enExperience,
    oobe: enOOBE,
    desktop: enDesktop,
    aruba: enAruba,
    scarlett: enScarlett,
    kiosk: enKiosk,
    oasis: enOasis,
    recovery: enRecovery,
    ending: enEnding,
  },

  'pt-BR': {
    common: ptBRCommon,
    setup: ptBRSetup,
    regional: ptBRRegional,
    shells: ptBRShells,
    experience: ptBRExperience,
    oobe: ptBROOBE,
    desktop: ptBRDesktop,
    aruba: ptBRAruba,
    scarlett: ptBRScarlett,
    kiosk: ptBRKiosk,
    oasis: ptBROasis,
    recovery: ptBRRecovery,
    ending: ptBREnding,
  },
},

    lng: detectInitialLanguage(),

    fallbackLng: 'en',

    supportedLngs: [...supportedLanguages],

    ns: [
  'common',
  'setup',
  'regional',
  'shells',
  'experience',
  'oobe',
  'desktop',
  'aruba',
  'scarlett',
  'kiosk',
  'oasis',
  'recovery',
  'ending',
],

    defaultNS: 'common',

    interpolation: {
      escapeValue: false,
    },

    react: {
      useSuspense: false,
    },
  })

export default i18n
