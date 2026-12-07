

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type {
  SystemPhase,
  ShellId,
  ShellStatus,
  UserPreferences,
  SetupActivationState,
  ShellActivationState,
} from '../types/system.types'

import type { WCOSLanguage } from '../i18n'

import type {
  RegionalFormat,
  KeyboardLayout,
} from '../regional'

import {
  languageRegionalDefaults,
  regionalKeyboardDefaults,
} from '../regional'

import {
  defaultPreferences,
  defaultShells,
  defaultSetupActivation,
  defaultShellActivation,
} from './system.defaults'

import {
  validateRegionalPreferences,
} from '../regional'

import { validateProductKey, isShellLicensed, licenseCatalog } from '../licensing'
import type { LicenseEntitlement, ProductKeyValidationResult } from '../licensing'

interface SystemStore {
  /* LICENSING & ACTIVATION */
  setupActivation: SetupActivationState
  installedLicenses: readonly LicenseEntitlement[]
  shellActivation: ShellActivationState
  validateSetupProductKey: (key: string) => ProductKeyValidationResult
  skipSetupActivation: () => void
  resetSetupActivation: () => void
  commitSetupLicense: () => void
  registerLicense: (licenseId: string) => void
  activateShellLicense: (shell: ShellId) => void

  /* SYSTEM STATE */

  phase: SystemPhase

  setPhase: (phase: SystemPhase) => void

  /* USER PREFERENCES */

  preferences: UserPreferences

  setPreference: <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K],
  ) => void

  resetPreferences: () => void

  /* LANGUAGE & REGIONAL STATE */

setDisplayLanguage: (
  language: WCOSLanguage
) => void

setRegionalFormat: (
  format: RegionalFormat
) => void

setKeyboardLayout: (
  layout: KeyboardLayout
) => void

setTimeZone: (
  timeZone: string
) => void

resetRegionalPreferences: () => void

  /* SHELL STATE */

  activeShell: ShellId | null

  shells: Record<ShellId, ShellStatus>

  setShellStatus: (
    shell: ShellId,
    status: ShellStatus,
  ) => void

  activateShell: (shell: ShellId) => void

  /* DEVELOPMENT UTILITIES */

  resetSystem: () => void
}

export const useSystemStore = create<SystemStore>()(
  persist(
    (set, get) => ({
      /* LICENSING & ACTIVATION */

      setupActivation: { ...defaultSetupActivation },
      installedLicenses: [],
      shellActivation: { ...defaultShellActivation },

      validateSetupProductKey: (key) => {
        set({ setupActivation: { status: 'validating' } })
        const result = validateProductKey(key)
        set({
          setupActivation: result.valid
            ? { status: 'accepted', license: result.license }
            : { status: 'invalid', error: result.error },
        })
        return result
      },

      skipSetupActivation: () =>
        set({ setupActivation: { status: 'skipped' } }),

      resetSetupActivation: () =>
        set({ setupActivation: { ...defaultSetupActivation } }),

      commitSetupLicense: () => {
        const activation = get().setupActivation
        if (activation.status === 'accepted') {
          get().registerLicense(activation.license.id)
        }
      },

      registerLicense: (licenseId) => {
        const entry = licenseCatalog.find(item => item.license.id === licenseId)
        if (!entry) return
        const license: LicenseEntitlement = entry.license
        set(state => {
          if (state.installedLicenses.some(item => item.id === licenseId)) {
            return state
          }
          const shellActivation = { ...state.shellActivation }
          for (const shell of license.coveredShells) {
            if (shellActivation[shell] === 'unactivated') {
              shellActivation[shell] = 'pending'
            }
          }
          return {
            installedLicenses: [...state.installedLicenses, license],
            shellActivation,
          }
        })
      },

      activateShellLicense: (shell) =>
        set(state => {
          if (!state.installedLicenses.some(license => isShellLicensed(license, shell))) {
            return state
          }
          if (state.shells[shell] !== 'ready' && state.shells[shell] !== 'active') {
            return state
          }
          return {
            shellActivation: { ...state.shellActivation, [shell]: 'activated' },
          }
        }),

      /* SYSTEM LIFECYCLE */

      phase: 'setup',

      setPhase: (phase) => set({ phase }),

      /* USER PREFERENCES */

      preferences: { ...defaultPreferences },

      setPreference: (key, value) =>
        set((state) => ({
          preferences: {
            ...state.preferences,
            [key]: value,
          },
        })),

      resetPreferences: () =>
        set({
          preferences: { ...defaultPreferences },
        }),
        

/* LANGUAGE & REGIONAL STATE */

setDisplayLanguage: (language) =>
  set((state) => {
    const preferences = state.preferences

    if (preferences.displayLanguage === language) {
      return state
    }

    const defaults =
      languageRegionalDefaults[language]

    const regionalFormat =
      preferences.regionalFormatCustomized
        ? preferences.regionalFormat
        : defaults.regionalFormat

    const keyboardLayout =
      preferences.keyboardLayoutCustomized
        ? preferences.keyboardLayout
        : regionalKeyboardDefaults[regionalFormat]

    return {
      preferences: {
        ...preferences,

        displayLanguage: language,
        regionalFormat,
        keyboardLayout,
      },
    }
  }),

setRegionalFormat: (format) =>
  set((state) => ({
    preferences: {
      ...state.preferences,

      regionalFormat: format,
      regionalFormatCustomized: true,

      keyboardLayout:
        state.preferences.keyboardLayoutCustomized
          ? state.preferences.keyboardLayout
          : regionalKeyboardDefaults[format],
    },
  })),

setKeyboardLayout: (layout) =>
  set((state) => ({
    preferences: {
      ...state.preferences,

      keyboardLayout: layout,
      keyboardLayoutCustomized: true,
    },
  })),

setTimeZone: (timeZone) =>
  set((state) => ({
    preferences: {
      ...state.preferences,
      timeZone,
    },
  })),

resetRegionalPreferences: () =>
  set((state) => {
    const defaults =
      languageRegionalDefaults[
        state.preferences.displayLanguage
      ]

    return {
      preferences: {
        ...state.preferences,

        regionalFormat: defaults.regionalFormat,
        keyboardLayout: defaults.keyboardLayout,

        regionalFormatCustomized: false,
        keyboardLayoutCustomized: false,
      },
    }
  }),

      /* SHELL STATE */

      activeShell: null,

      shells: { ...defaultShells },

      setShellStatus: (shell, status) =>
        set((state) => {
          if (
            status === 'active' ||
            state.activeShell === shell
          ) {
            return state
          }

          return {
            shells: {
              ...state.shells,
              [shell]: status,
            },
          }
        }),

      activateShell: (shell) =>
        set((state) => {
          if (state.activeShell === shell) {
            return state
          }

          if (state.shells[shell] !== 'ready') {
            return state
          }

          const shells = { ...state.shells }

          if (state.activeShell) {
            shells[state.activeShell] = 'ready'
          }

          shells[shell] = 'active'

          return {
            activeShell: shell,
            shells,
          }
        }),

      /* DEVELOPMENT RESET */

      resetSystem: () =>
        set({
          phase: 'setup',
          setupActivation: { ...defaultSetupActivation },
          installedLicenses: [],
          shellActivation: { ...defaultShellActivation },
          activeShell: null,
          shells: { ...defaultShells },
          preferences: { ...defaultPreferences },
        }),
    }),

    {
      name: 'wcos-refresh-system-state',

      version: 1,

      partialize: (state) => ({
        preferences: state.preferences,
      }),

      
merge: (persistedState, currentState) => {
  const saved =
    persistedState as Partial<typeof currentState>
      | undefined

  const mergedPreferences = {
    ...defaultPreferences,
    ...saved?.preferences,
  }

  const validatedRegionalPreferences =
    validateRegionalPreferences(
      mergedPreferences,
      defaultPreferences,
    )

  return {
    ...currentState,

    preferences: {
      ...mergedPreferences,
      ...validatedRegionalPreferences,
    },
  }
},

    },
  ),
)
