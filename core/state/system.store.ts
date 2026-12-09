

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type {
  SystemPhase,
  ShellId,
  ShellStatus,
  UserPreferences,
  SetupActivationState,
  SetupEditionState,
  SetupInstallationState,
  SetupErrorState,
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
  defaultSetupEdition,
  defaultSetupInstallation,
  defaultSetupError,
  defaultShellActivation,
} from './system.defaults'

import {
  validateRegionalPreferences,
} from '../regional'

import { validateProductKey, isShellLicensed, licenseCatalog, getAvailableInstallationShells } from '../licensing'
import type { LicenseEntitlement, ProductKeyValidationResult } from '../licensing'

import { shellMetadataList, isShellId } from '../shells'

import { isInstallationType, validateInstallationType } from '../installation'
import type { InstallationType, InstallationTypeValidationResult } from '../installation'

import { resolveInstallationSetupErrorId } from '../setup-errors'

function allowedSetupShells(activation: SetupActivationState) {
  return getAvailableInstallationShells(
    activation.status === 'accepted' ? activation.license : null,
  )
}

function reconcileEdition(
  edition: SetupEditionState,
  activation: SetupActivationState,
): SetupEditionState {
  const allowed = allowedSetupShells(activation)
  return {
    selectedShell: allowed.includes(edition.selectedShell)
      ? edition.selectedShell
      : shellMetadataList.find(shell => allowed.includes(shell.id))?.id
        ?? defaultSetupEdition.selectedShell,
    installationTarget: null,
  }
}

function authorizedInstallationTarget(state: SystemStore): ShellId | null {
  const { setupActivation, setupEdition } = state
  const target = setupEdition.installationTarget
  if (setupActivation.status !== 'accepted' && setupActivation.status !== 'skipped') return null
  return isShellId(target) && target === setupEdition.selectedShell &&
    allowedSetupShells(setupActivation).includes(target) ? target : null
}

interface SystemStore {
  setupError: SetupErrorState
  clearSetupError: () => void

  setupInstallation: SetupInstallationState
  selectInstallationType: (type: InstallationType) => boolean
  confirmInstallationType: () => InstallationTypeValidationResult
  clearInstallationTypeConfirmation: () => void
  resetSetupInstallation: () => void

  setupEdition: SetupEditionState
  selectSetupShell: (shell: ShellId) => boolean
  reconcileSetupEdition: () => void
  confirmInstallationTarget: () => boolean
  clearInstallationTarget: () => void
  resetSetupEdition: () => void

  /* LICENSING & ACTIVATION */
  setupActivation: SetupActivationState
  installedLicenses: readonly LicenseEntitlement[]
  shellActivation: ShellActivationState
  beginSetupActivationValidation: () => void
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

      setupError: { ...defaultSetupError },
      clearSetupError: () => set({ setupError: { ...defaultSetupError } }),

      setupInstallation: { ...defaultSetupInstallation },

      selectInstallationType: (type) => {
        const state = get()
        if (!authorizedInstallationTarget(state) || !isInstallationType(type)) return false
        if (state.setupInstallation.selectedType !== type) {
          set({ setupInstallation: { selectedType: type, confirmedType: null }, setupError: { ...defaultSetupError } })
        }
        return true
      },

      confirmInstallationType: () => {
        const state = get()
        const result = validateInstallationType({
          installationTarget: authorizedInstallationTarget(state),
          selectedType: state.setupInstallation.selectedType,
        })
        const errorId = resolveInstallationSetupErrorId(result)
        set({
          setupInstallation: {
            ...state.setupInstallation,
            confirmedType: result.valid ? result.type : null,
          },
          setupError: errorId === null
            ? { ...defaultSetupError }
            : { status: 'active', errorId },
        })
        return result
      },

      clearInstallationTypeConfirmation: () =>
        set(state => ({ setupInstallation: { ...state.setupInstallation, confirmedType: null }, setupError: { ...defaultSetupError } })),

      resetSetupInstallation: () =>
        set({ setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError } }),

      setupEdition: { ...defaultSetupEdition },

      selectSetupShell: (shell) => {
        const state = get()
        if (!isShellId(shell) ||
            !allowedSetupShells(state.setupActivation).includes(shell)) return false
        if (state.setupEdition.selectedShell !== shell) {
          set({ setupEdition: { selectedShell: shell, installationTarget: null }, setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError } })
        }
        return true
      },

      reconcileSetupEdition: () =>
        set(state => ({
          setupEdition: reconcileEdition(state.setupEdition, state.setupActivation),
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError },
        })),

      confirmInstallationTarget: () => {
        const { setupActivation, setupEdition } = get()
        if (setupActivation.status !== 'accepted' &&
            setupActivation.status !== 'skipped') return false
        if (!isShellId(setupEdition.selectedShell) ||
            !allowedSetupShells(setupActivation).includes(setupEdition.selectedShell)) return false
        if (setupEdition.installationTarget !== setupEdition.selectedShell) {
          set({ setupEdition: { ...setupEdition, installationTarget: setupEdition.selectedShell },
            setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError } })
        }
        return true
      },

      clearInstallationTarget: () =>
        set(state => ({
          setupEdition: { ...state.setupEdition, installationTarget: null },
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError },
        })),

      resetSetupEdition: () =>
        set(state => ({
          setupEdition: reconcileEdition(defaultSetupEdition, state.setupActivation),
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError },
        })),

      setupActivation: { ...defaultSetupActivation },
      installedLicenses: [],
      shellActivation: { ...defaultShellActivation },

      beginSetupActivationValidation: () =>
        set(state => ({
          setupActivation: { status: 'validating' },
          setupEdition: { ...state.setupEdition, installationTarget: null },
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError },
        })),

      validateSetupProductKey: (key) => {
        if (get().setupActivation.status !== 'validating') {
          get().beginSetupActivationValidation()
        }
        const result = validateProductKey(key)
        const activation: SetupActivationState = result.valid
          ? { status: 'accepted', license: result.license }
          : { status: 'invalid', error: result.error }
        set(state => ({
          setupActivation: activation,
          setupEdition: reconcileEdition(state.setupEdition, activation),
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError },
        }))
        return result
      },

      skipSetupActivation: () =>
        set(state => ({
          setupActivation: { status: 'skipped' },
          setupEdition: reconcileEdition(state.setupEdition, { status: 'skipped' }),
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError },
        })),

      resetSetupActivation: () =>
        set(state => ({
          setupActivation: { ...defaultSetupActivation },
          setupEdition: reconcileEdition(state.setupEdition, defaultSetupActivation),
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError },
        })),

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
          setupEdition: { ...defaultSetupEdition },
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError },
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
