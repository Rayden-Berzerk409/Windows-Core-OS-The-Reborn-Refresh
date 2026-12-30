import { advanceJob, canManage, jobStatus, mshellIds, returnPhase } from '../mshell/mshell.policy'
import type { Job, Swap } from '../mshell/mshell.policy'
import type { InstalledShellSession, ShellHandover } from '../shell-session/shell-session.types'
import { matchDemoCredential } from '../shell-session/shell-session.policy'
import { isOEMProfileId } from '../boot/boot.types'
import type { BootRestartReason, BootSession } from '../boot/boot.types'
import { defaultPrivacySettings, displayNameMaxLength, isAccountPicture } from '../account'
import type { PrivacySettingId, PrivacySettings, UserAccount } from '../account'
import { generateDeviceName, isValidDeviceName } from '../device'
import { createStorageTopology, storageProfileCatalog, executeStorageOperation, validateStorageTopology, validateInstallationStorage, prepareInstallationStorage } from '../storage'
import type { StorageProfileId, StorageTopology, StorageOperation, StorageOperationResult, InstallationStorageValidation, InstallationStorageResult } from '../storage'
import type { SetupStorageState, StorageSelection, StorageSessionError, StorageSessionRejection } from '../types/system.types'


import { createRecoverySlice, defaultRecoveryState } from './recovery.slice'
import { blockingFault, FAILED_STARTS_LIMIT } from '../recovery'
import type { RecoverySlice } from '../recovery'

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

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
  defaultSetupStorage,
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
import {
  createOOBEProvisioningPolicy,
  resolveOnlineProvisioningPolicy,
  resolveOfflineProvisioningPolicy,
} from '../provisioning'

import type {
  OOBEProvisioningPolicy,
} from '../provisioning'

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

function invalidateStorage(state: SetupStorageState): SetupStorageState {
  return state.status === 'ready' && state.confirmedDestination !== null
    ? { ...state, confirmedDestination: null } : state
}
function storageAuthorized(state: SystemStore): ShellId | null {
  return state.phase === 'setup' && state.setupInstallation.confirmedType === 'custom' &&
    state.setupInstallation.selectedType === 'custom' ? authorizedInstallationTarget(state) : null
}
function selectable(topology: StorageTopology, selection: StorageSelection): boolean {
  return topology.disks.some(d => d.id === selection.diskId &&
    d.regions.some(r => r.id === selection.regionId && r.kind !== 'reserved'))
}
function firstSelection(topology: StorageTopology): StorageSelection | null {
  for (const disk of topology.disks) {
    const region = disk.regions.find(r => r.kind !== 'reserved')
    if (region) return { diskId: disk.id, regionId: region.id }
  }
  return null
}
function readyStorage(profileId: StorageProfileId): SetupStorageState {
  const topology = createStorageTopology(profileId)
  return { status: 'ready', profileId, topology, selection: firstSelection(topology), confirmedDestination: null }
}

/* Where the OOBE continues after one of its own restarts. */
export type OOBEResume =
  | { readonly point: 'start' }
  | {
      readonly point: 'after-console-update' | 'after-device-name'
      readonly additionalKeyboardLayouts: readonly KeyboardLayout[]
    }

type DeviceNamingConfiguration = Pick<
  UserPreferences,
  | 'regionalFormat'
  | 'keyboardLayout'
  | 'timeZone'
  | 'regionalFormatCustomized'
  | 'keyboardLayoutCustomized'
> & { additionalKeyboardLayouts: readonly KeyboardLayout[] }

/* Restart of the OOBE that later continues where it was. */
function restartKeepingOOBE(
  current: UserPreferences,
  configuration: DeviceNamingConfiguration,
  point: Exclude<OOBEResume['point'], 'start'>,
  restartReason: BootRestartReason,
) {
  const preferences: UserPreferences = {
    ...current,
    regionalFormat: configuration.regionalFormat,
    keyboardLayout: configuration.keyboardLayout,
    timeZone: configuration.timeZone,
    regionalFormatCustomized: configuration.regionalFormatCustomized,
    keyboardLayoutCustomized: configuration.keyboardLayoutCustomized,
  }
  const bootSession: BootSession = {
    context: 'oobe-restart',
    mode: preferences.experienceMode,
    oem: preferences.oemProfile,
    dellLogoVariant: preferences.dellLogoVariant,
    restartReason,
  }
  const oobeResume: OOBEResume = {
    point,
    additionalKeyboardLayouts: [...configuration.additionalKeyboardLayouts],
  }

  return {
    preferences,
    oobeResume,
    phase: 'restart' as const,
    restartMode: preferences.experienceMode,
    bootSession,
  }
}

export interface SystemStore extends RecoverySlice {
  userAccount: UserAccount | null
  privacySettings: PrivacySettings
  signInUserAccount: (account: UserAccount) => boolean
  setUserAccountPin: (pin: string) => boolean
  setPrivacySetting: (setting: PrivacySettingId, enabled: boolean) => boolean
  deviceName: string | null
  oobeResume: OOBEResume | null
  nameDeviceAndRestart: (name: string, configuration: DeviceNamingConfiguration) => boolean
  updateConsoleAndRestart: (configuration: DeviceNamingConfiguration) => boolean
  assignDefaultDeviceName: () => boolean
  bootSession: BootSession | null
  startInstallationBoot: (profileId: StorageProfileId) => boolean
  beginInstalledBoot: () => boolean
  beginDevicePreparation: (expected: BootSession) => boolean
  beginShellProvisioning: (expected: BootSession) => boolean
  completeDevicePreparation: (expected: BootSession) => boolean
  completeFirstExperienceBoot: (expected: BootSession) => boolean
  requestOOBERestart: () => boolean
completeOOBERestartBoot: (expected: BootSession) => boolean
  completeInstallationBoot: (expected: BootSession) => boolean
  restartMode: UserPreferences['experienceMode'] | null
  completeSetup: (expectedStorage: SetupStorageState, mode: UserPreferences['experienceMode']) => boolean

  setupStorage: SetupStorageState
  initializeSetupStorage: () => boolean
  setStorageProfile: (profileId: StorageProfileId) => boolean
  selectStorageRegion: (selection: StorageSelection) => boolean
  clearStorageSelection: () => void
  dispatchStorageOperation: (operation: StorageOperation) => StorageOperationResult | StorageSessionRejection
  refreshSetupStorage: () => boolean
  validateSetupStorageDestination: () => InstallationStorageValidation | { readonly valid: false; readonly error: StorageSessionError }
  confirmSetupStorageDestination: () => InstallationStorageResult | StorageSessionRejection
  clearStorageDestination: () => void
  reconstructSetupStorage: () => boolean
  resetSetupStorage: () => void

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

oobeProvisioningPolicy: OOBEProvisioningPolicy
activateOOBEOnlineProvisioning: () => boolean

activateOOBEExpressOfflineProvisioning: () => boolean

activateOOBEBypassNRO: () => boolean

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

  installedShellSession: InstalledShellSession | null
  beginShellSession: (snapshot: ShellHandover) => boolean
  finishShellStartup: () => boolean
  showShellSignIn: () => boolean
  authenticateShell: (credential: string) => boolean
  finishShellWelcome: () => boolean
  lockShell: () => boolean
  /* From the settings of any shell to the credits. */
  finishExperience: () => boolean
  powerShell: (action: 'restart' | 'shutdown' | 'start') => boolean

  mshellJob: Job | null
  mshellSwap: Swap | null
  mshellNotices: readonly ShellId[]
  mshellBackups: readonly ShellId[]
  /* Prepared shells that the visitor took out of the task view. */
  mshellHidden: readonly ShellId[]
  mshellStyle: Swap['style']
  setMShellStyle: (style: Swap['style']) => void
  showMShell: (shell: ShellId, visible: boolean) => void
  removeMShell: (shell: ShellId) => boolean
  syncMShellBackups: (online: boolean) => void
  beginMShellJob: (shell: ShellId) => boolean
  tickMShellJob: (expected: Job, online: boolean) => void
  cancelMShellJob: () => void
  dismissMShellNotice: (shell: ShellId) => void
  requestMShellSwap: (shell: ShellId) => boolean
  completeMShellSwap: (expected: Swap) => boolean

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
/* ========================================
   WCOS OOBE Provisioning Authorization
   ======================================== */

function isOOBEProvisioningAuthorized(
  state: SystemStore,
): boolean {
  const shell =
    state.setupEdition.installationTarget

  return (
    state.phase === 'oobe' &&
    state.bootSession === null &&
    state.restartMode === null &&
    shell !== null &&
    state.shells[shell] === 'ready'
  )
}
export const useSystemStore = create<SystemStore>()(
  persist(
    (set, get) => ({
      /* CORE RECOVERY WINPE */
      ...createRecoverySlice(set, get),

      /* LICENSING & ACTIVATION */

      setupStorage: { ...defaultSetupStorage },
      initializeSetupStorage: () => {
        const state = get()
        if (!storageAuthorized(state)) return false
        if (state.setupStorage.status === 'idle') set({ setupStorage: readyStorage(state.setupStorage.profileId) })
        return true
      },
      setStorageProfile: (profileId) => {
        const state = get()
        if (state.phase !== 'setup' || !Object.prototype.hasOwnProperty.call(storageProfileCatalog, profileId)) return false
        if (state.setupStorage.profileId === profileId) return true
        set({ setupStorage: storageAuthorized(state) ? readyStorage(profileId) : { status: 'idle', profileId } })
        return true
      },
      selectStorageRegion: (selection) => {
        const state = get(), storage = state.setupStorage
        if (!storageAuthorized(state) || storage.status !== 'ready' || !selectable(storage.topology, selection)) return false
        if (storage.selection?.diskId !== selection.diskId || storage.selection.regionId !== selection.regionId)
          set({ setupStorage: { ...storage, selection: { ...selection }, confirmedDestination: null } })
        return true
      },
      clearStorageSelection: () => {
        const storage = get().setupStorage
        if (storage.status === 'ready' && storage.selection !== null)
          set({ setupStorage: { ...storage, selection: null, confirmedDestination: null } })
      },
      dispatchStorageOperation: (operation) => {
        const state = get(), storage = state.setupStorage
        if (!storageAuthorized(state) || storage.status !== 'ready') return { success: false, error: 'storage-session-unavailable' }
        const result = executeStorageOperation(storage.topology, operation)
        if (result.success) set({ setupStorage: { ...storage, topology: result.topology,
          selection: { diskId: operation.diskId, regionId: result.selectedRegionId }, confirmedDestination: null } })
        return result
      },
      refreshSetupStorage: () => {
        const state = get(), storage = state.setupStorage
        if (!storageAuthorized(state) || storage.status !== 'ready' || validateStorageTopology(storage.topology).length) return false
        if (!storage.selection || !selectable(storage.topology, storage.selection))
          set({ setupStorage: { ...storage, selection: firstSelection(storage.topology), confirmedDestination: null } })
        return true
      },
      validateSetupStorageDestination: () => {
        const state = get(), storage = state.setupStorage, shellId = storageAuthorized(state)
        if (!shellId || storage.status !== 'ready') return { valid: false, error: 'storage-session-unavailable' }
        if (!storage.selection) return { valid: false, error: 'storage-selection-required' }
        return validateInstallationStorage(storage.topology, { shellId, ...storage.selection })
      },
      confirmSetupStorageDestination: () => {
        const state = get(), storage = state.setupStorage, shellId = storageAuthorized(state)
        if (!shellId || storage.status !== 'ready') return { success: false, error: 'storage-session-unavailable' }
        if (!storage.selection) return { success: false, error: 'storage-selection-required' }
        const result = prepareInstallationStorage(storage.topology, { shellId, ...storage.selection })
        if (result.success) set({ setupStorage: { ...storage, topology: result.topology,
          selection: { diskId: result.target.diskId, regionId: result.target.partitionId },
          confirmedDestination: { shellId, target: result.target, availableSectors: result.availableSectors, recommendedSatisfied: result.recommendedSatisfied } } })
        return result
      },
      clearStorageDestination: () => {
        const storage = get().setupStorage, next = invalidateStorage(storage)
        if (next !== storage) set({ setupStorage: next })
      },
      reconstructSetupStorage: () => { const state=get(); if(!storageAuthorized(state))return false; set({setupStorage:readyStorage(state.setupStorage.profileId)});return true },
      resetSetupStorage: () => set({ setupStorage: { ...defaultSetupStorage } }),

      setupError: { ...defaultSetupError },
      clearSetupError: () => set({ setupError: { ...defaultSetupError } }),

      setupInstallation: { ...defaultSetupInstallation },

      selectInstallationType: (type) => {
        const state = get()
        if (!authorizedInstallationTarget(state) || !isInstallationType(type)) return false
        if (state.setupInstallation.selectedType !== type) {
          set({ setupInstallation: { selectedType: type, confirmedType: null }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage) })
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
          setupStorage: result.valid && result.type === 'custom' ?
            (state.phase === 'setup' && state.setupStorage.status === 'idle' ? readyStorage(state.setupStorage.profileId) : state.setupStorage)
            : invalidateStorage(state.setupStorage),
          setupError: errorId === null
            ? { ...defaultSetupError }
            : { status: 'active', errorId },
        })
        return result
      },

      clearInstallationTypeConfirmation: () =>
        set(state => ({ setupInstallation: { ...state.setupInstallation, confirmedType: null }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage) })),

      resetSetupInstallation: () =>
        set({ setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage) }),

      setupEdition: { ...defaultSetupEdition },

      selectSetupShell: (shell) => {
        const state = get()
        if (!isShellId(shell) ||
            !allowedSetupShells(state.setupActivation).includes(shell)) return false
        if (state.setupEdition.selectedShell !== shell) {
          set({ setupEdition: { selectedShell: shell, installationTarget: null }, setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage) })
        }
        return true
      },

      reconcileSetupEdition: () =>
        set(state => ({
          setupEdition: reconcileEdition(state.setupEdition, state.setupActivation),
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage),
        })),

      confirmInstallationTarget: () => {
        const { setupActivation, setupEdition } = get()
        if (setupActivation.status !== 'accepted' &&
            setupActivation.status !== 'skipped') return false
        if (!isShellId(setupEdition.selectedShell) ||
            !allowedSetupShells(setupActivation).includes(setupEdition.selectedShell)) return false
        if (setupEdition.installationTarget !== setupEdition.selectedShell) {
          set({ setupEdition: { ...setupEdition, installationTarget: setupEdition.selectedShell },
            setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage) })
        }
        return true
      },

      clearInstallationTarget: () =>
        set(state => ({
          setupEdition: { ...state.setupEdition, installationTarget: null },
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage),
        })),

      resetSetupEdition: () =>
        set(state => ({
          setupEdition: reconcileEdition(defaultSetupEdition, state.setupActivation),
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage),
        })),

      setupActivation: { ...defaultSetupActivation },
      installedLicenses: [],
      shellActivation: { ...defaultShellActivation },

      beginSetupActivationValidation: () =>
        set(state => ({
          setupActivation: { status: 'validating' },
          setupEdition: { ...state.setupEdition, installationTarget: null },
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage),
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
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage),
        }))
        return result
      },

      skipSetupActivation: () =>
        set(state => ({
          setupActivation: { status: 'skipped' },
          setupEdition: reconcileEdition(state.setupEdition, { status: 'skipped' }),
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage),
        })),

      resetSetupActivation: () =>
        set(state => ({
          setupActivation: { ...defaultSetupActivation },
          setupEdition: reconcileEdition(state.setupEdition, defaultSetupActivation),
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: invalidateStorage(get().setupStorage),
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

      completeSetup: (expectedStorage, mode) => {
        const state = get()
        const shell = storageAuthorized(state)
        const storage = state.setupStorage
        if (!shell || storage !== expectedStorage || storage.status !== 'ready' ||
          storage.confirmedDestination?.shellId !== shell || state.shells[shell] !== 'unavailable') return false
        const target = storage.confirmedDestination.target
        const validation = validateInstallationStorage(storage.topology, {
          shellId: shell, diskId: target.diskId, regionId: target.partitionId,
        })
        if (!validation.valid) return false
        const activation = state.setupActivation
        const entry = activation.status === 'accepted'
          ? licenseCatalog.find(item => item.license.id === activation.license.id) : undefined
        if (activation.status === 'accepted' && !entry) return false
        const installedLicenses = [...state.installedLicenses]
        const shellActivation = { ...state.shellActivation }
        if (entry && !installedLicenses.some(item => item.id === entry.license.id)) {
          installedLicenses.push(entry.license)
          for (const covered of entry.license.coveredShells) {
            if (shellActivation[covered] === 'unactivated') shellActivation[covered] = 'pending'
          }
        }
        set({ installedLicenses, shellActivation, shells: { ...state.shells, [shell]: 'staged' },
          restartMode: mode, phase: 'restart', bootSession: { context: 'installed-system', mode, oem: state.preferences.oemProfile, dellLogoVariant: state.preferences.dellLogoVariant } })
        return true
      },

      /* SYSTEM LIFECYCLE */

oobeProvisioningPolicy:
  createOOBEProvisioningPolicy(),

/* ========================================
   WCOS Provisioning Policy Activation
   Engine V1.0
   ======================================== */

activateOOBEOnlineProvisioning: () => {
  const state = get()

  if (
    !isOOBEProvisioningAuthorized(state) ||
    state.oobeProvisioningPolicy.bypassNROEnabled
  ) {
    return false
  }

  if (
    state.oobeProvisioningPolicy.mode === 'online'
  ) {
    return true
  }

  set({
    oobeProvisioningPolicy:
      resolveOnlineProvisioningPolicy(
        state.oobeProvisioningPolicy,
      ),
  })

  return true
},

activateOOBEExpressOfflineProvisioning: () => {
  const state = get()

  if (
    !isOOBEProvisioningAuthorized(state) ||
    state.oobeProvisioningPolicy.bypassNROEnabled
  ) {
    return false
  }

  if (
    state.oobeProvisioningPolicy
      .offlineActivationSource === 'express'
  ) {
    return true
  }

  set({
    oobeProvisioningPolicy:
      resolveOfflineProvisioningPolicy(
        state.oobeProvisioningPolicy,
        'express',
      ),
  })

  return true
},

activateOOBEBypassNRO: () => {
  const state = get()

  if (!isOOBEProvisioningAuthorized(state)) {
    return false
  }

  const { preferences } = state

  const session: BootSession = {
  context: 'oobe-restart',
  mode: preferences.experienceMode,
  oem: preferences.oemProfile,
  dellLogoVariant:
    preferences.dellLogoVariant,
  restartReason: 'bypass-nro',
}

  const policy =
    resolveOfflineProvisioningPolicy(
      state.oobeProvisioningPolicy,
      'bypass-nro',
    )

  set({
    oobeProvisioningPolicy: policy,
    oobeResume: { point: 'start' },
    phase: 'restart',
    restartMode: session.mode,
    bootSession: session,
  })

  return true
},

/* USER ACCOUNT */

userAccount: null,
privacySettings: defaultPrivacySettings,

signInUserAccount: (account) => {
  const state = get()
  const { mode, bypassNROEnabled } = state.oobeProvisioningPolicy

  // BypassNRO allows local accounts without forbidding online ones.
  const allowed =
    account.kind === 'local'
      ? mode === 'offline'
      : mode === 'online' || bypassNROEnabled

  if (!isOOBEProvisioningAuthorized(state) || !allowed) {
    return false
  }

  set({ userAccount: account })
  return true
},

setUserAccountPin: (pin) => {
  const state = get()
  const account = state.userAccount

  if (
    !isOOBEProvisioningAuthorized(state) ||
    account === null ||
    account.kind === 'local'
  ) {
    return false
  }

  set({ userAccount: { ...account, pin } })
  return true
},

setPrivacySetting: (setting, enabled) => {
  const state = get()
  if (!isOOBEProvisioningAuthorized(state)) return false

  set({
    privacySettings: { ...state.privacySettings, [setting]: enabled },
  })
  return true
},

/* DEVICE IDENTITY */

deviceName: null,
oobeResume: null,

nameDeviceAndRestart: (name, configuration) => {
  const state = get()

  if (
    !isOOBEProvisioningAuthorized(state) ||
    !isValidDeviceName(name)
  ) {
    return false
  }

  set({
    deviceName: name,
    ...restartKeepingOOBE(
      state.preferences, configuration, 'after-device-name', 'device-name',
    ),
  })

  return true
},

/* A console restarts to finish its first update. */
updateConsoleAndRestart: (configuration) => {
  const state = get()

  if (
    !isOOBEProvisioningAuthorized(state) ||
    state.setupEdition.installationTarget !== 'scarlett'
  ) {
    return false
  }

  set(restartKeepingOOBE(
    state.preferences, configuration, 'after-console-update', 'console-update',
  ))

  return true
},

assignDefaultDeviceName: () => {
  if (!isOOBEProvisioningAuthorized(get())) return false
  set({ deviceName: generateDeviceName() })
  return true
},

phase: 'experience-configuration',
restartMode: null,
bootSession: null,
      startInstallationBoot: (profileId) => {
        const state = get()
        if (state.phase !== 'experience-configuration' ||
          !Object.prototype.hasOwnProperty.call(storageProfileCatalog, profileId)) return false
        const { preferences } = state
        set({ phase: 'boot', setupStorage: { status: 'idle', profileId },
          bootSession: { context: 'installation-media', mode: preferences.experienceMode,
            oem: preferences.oemProfile, dellLogoVariant: preferences.dellLogoVariant } })
        return true
      },
      beginInstalledBoot: () => {
        const state = get()
        if (state.phase !== 'restart' || state.restartMode === null || !state.bootSession || state.bootSession.context === 'installation-media') return false
        set({ phase: 'boot', restartMode: null })
        return true
      },
      beginDevicePreparation: (expected) => {
        const state = get()
        const shell = state.setupEdition.installationTarget
        if (state.phase !== 'boot' || state.bootSession !== expected || expected.context !== 'installed-system' || !shell || state.shells[shell] !== 'staged') return false
        set({ phase: 'device-preparation' })
        return true
      },
      beginShellProvisioning: (expected) => {
        const state = get()
        const shell = state.setupEdition.installationTarget
        if (state.phase !== 'device-preparation' || state.bootSession !== expected || expected.context !== 'installed-system' || !shell || state.shells[shell] !== 'staged') return false
        set({ shells: { ...state.shells, [shell]: 'provisioning' } })
        return true
      },
      completeDevicePreparation: (expected) => {
        const state = get()
        const shell = state.setupEdition.installationTarget
        if (state.phase !== 'device-preparation' || state.bootSession !== expected || expected.context !== 'installed-system' || !shell || state.shells[shell] !== 'provisioning') return false
        set({ shells: { ...state.shells, [shell]: 'ready' }, phase: 'restart', restartMode: expected.mode,
          bootSession: { ...expected, context: 'first-experience' } })
        return true
      },
      completeFirstExperienceBoot: (expected) => {
        const state = get()
        const shell = state.setupEdition.installationTarget
        if (state.phase !== 'boot' || state.bootSession !== expected || expected.context !== 'first-experience' || !shell || state.shells[shell] !== 'ready') return false
        set({ phase: 'oobe', bootSession: null })
        return true
      },
      /* ========================================
   WCOS Contextual System Restart Engine
   Foundation — V1.0
   ======================================== */


requestOOBERestart: () => {
  const state = get()

  if (!isOOBEProvisioningAuthorized(state)) {
    return false
  }

  const { preferences } = state

  const session: BootSession = {
    context: 'oobe-restart',
    mode: preferences.experienceMode,
    oem: preferences.oemProfile,
    dellLogoVariant:
      preferences.dellLogoVariant,
  }

  set({
    phase: 'restart',
    restartMode: session.mode,
    bootSession: session,
  })

  return true
},

completeOOBERestartBoot: (expected) => {
  const state = get()

  const shell =
    state.setupEdition.installationTarget

  if (
    state.phase !== 'boot' ||
    state.bootSession !== expected ||
    expected.context !== 'oobe-restart' ||
    state.restartMode !== null ||
    !shell ||
    state.shells[shell] !== 'ready'
  ) {
    return false
  }

  set({
    phase: 'oobe',
    bootSession: null,
    restartMode: null,
  })

  return true
},
      completeInstallationBoot: (expected) => {
        const state = get()
        if (state.phase !== 'boot' || state.bootSession !== expected ||
          expected.context !== 'installation-media') return false
        set({ phase: 'setup', bootSession: null })
        return true
      },

      setPhase: (phase) => set(state => ({ phase, bootSession: phase === 'boot' ? state.bootSession : null })),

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

      installedShellSession: null,

      beginShellSession: (snapshot) => {
        const state = get()
        const shell = state.setupEdition.installationTarget
        if (!shell || !isOOBEProvisioningAuthorized(state) ||
            !state.userAccount || !state.deviceName ||
            state.installedShellSession !== null) return false

        const installedShellSession: InstalledShellSession = {
          shell,
          regional: { ...snapshot.regional },
          additionalKeyboardLayouts: [...snapshot.additionalKeyboardLayouts],
          offline: snapshot.offline,
          services: {
            ...snapshot.services,
            interests: [...snapshot.services.interests],
          },
          connection: snapshot.connection ? { ...snapshot.connection } : null,
        }
        const shells = { ...state.shells }
        if (state.activeShell) shells[state.activeShell] = 'ready'
        // The first backup of the list is the one of the erased installation.
        const restored = state.previousInstallation && snapshot.services.backup === 0 && state.userAccount.kind === 'microsoft'
          ? state.previousInstallation.shells.filter(id => id !== shell) : []
        for (const id of restored) shells[id] = 'ready'
        shells[shell] = 'active'
        set({
          installedShellSession,
          previousInstallation: null, faults: [], failedStarts: 0, recoveryRequest: null,
          mshellJob: null, mshellSwap: null, mshellNotices: restored, mshellBackups: [], mshellHidden: [],
          preferences: { ...state.preferences, ...snapshot.regional },
          activeShell: shell,
          shells,
          oobeResume: null, powerOn: null,
          phase: 'shell-startup',
        })
        return true
      },

      finishShellStartup: () => {
        const state = get()
        if (state.phase !== 'shell-startup' || state.powerOn || !state.installedShellSession ||
            blockingFault(state.faults, state.activeShell)) return false
        set({ phase: 'lockscreen', failedStarts: 0 })
        return true
      },

      showShellSignIn: () => {
        const state = get()
        if (state.phase !== 'lockscreen' || !state.installedShellSession) return false
        set({ phase: 'signin' })
        return true
      },

      authenticateShell: (credential) => {
        const state = get()
        if (state.phase !== 'signin' || !state.installedShellSession ||
            !state.userAccount || !matchDemoCredential(state.userAccount, credential)) return false
        set({ phase: 'shell-welcome' })
        return true
      },

      finishShellWelcome: () => {
        const state = get()
        if (state.phase !== 'shell-welcome' || !state.installedShellSession) return false
        set({ phase: 'desktop' })
        return true
      },

      lockShell: () => {
        const state = get()
        if (!state.installedShellSession ||
            (state.phase !== 'signin' && state.phase !== 'desktop')) return false
        set({ phase: 'lockscreen' })
        return true
      },

      finishExperience: () => {
        const state = get()
        if (state.phase !== 'desktop' || !state.installedShellSession) return false
        set({ phase: 'ending' })
        return true
      },

      powerShell: (action) => {
        const state = get()
        if (!state.installedShellSession) return false
        if (action === 'start') {
          if (state.phase !== 'shutdown') return false
        } else if (state.phase !== 'desktop' && state.phase !== 'signin' &&
                   state.phase !== 'lockscreen') return false
        if (action === 'restart' && state.recoveryRequest) return get().enterRecovery(state.recoveryRequest)
        if (action === 'start' && state.failedStarts >= FAILED_STARTS_LIMIT) return get().enterRecovery('failures')
        set({ phase: action === 'shutdown' ? 'shutdown' : 'shell-startup', powerOn: action === 'shutdown' ? null : 'post', recoveryRequest: null })
        return true
      },

      mshellJob: null,
      mshellSwap: null,
      mshellNotices: [],
      mshellBackups: [],
      mshellHidden: [],
      mshellStyle: 'standard',
      setMShellStyle: mshellStyle => set({ mshellStyle }),

      showMShell: (target, visible) => {
        const state = get()
        if (state.shells[target] !== 'ready') return
        const others = state.mshellHidden.filter(id => id !== target)
        set({ mshellHidden: visible ? others : [...others, target] })
      },

      removeMShell: target => {
        const state = get()
        // The shell in use and the one being prepared cannot be uninstalled.
        if (!canManage(state.phase) || state.shells[target] !== 'ready') return false
        const without = (list: readonly ShellId[]) => list.filter(id => id !== target)
        set({
          shells: { ...state.shells, [target]: 'unavailable' },
          mshellNotices: without(state.mshellNotices),
          mshellBackups: without(state.mshellBackups),
          mshellHidden: without(state.mshellHidden),
        })
        return true
      },

      syncMShellBackups: online => {
        const state = get()
        if (!online || !state.installedShellSession?.services.oneDriveBackup || state.userAccount?.kind !== 'microsoft') return
        const backups = mshellIds.filter(id => state.shells[id] === 'ready' || state.shells[id] === 'active')
        if (backups.every(id => state.mshellBackups.includes(id))) return
        set({ mshellBackups: [...new Set([...state.mshellBackups, ...backups])] })
      },

      beginMShellJob: (target) => {
        const state = get()
        const initial = state.shells[target]
        if (!isShellId(target) || !canManage(state.phase) || !state.installedShellSession ||
            state.mshellJob || (initial !== 'unavailable' && initial !== 'staged')) return false
        set({ mshellJob: { target, initial, stage: 'staged', elapsed: 0,
          express: state.preferences.experienceMode === 'express' },
          shells: { ...state.shells, [target]: 'staged' } })
        return true
      },

      tickMShellJob: (expected, online) => {
        const state = get()
        if (!state.installedShellSession || state.mshellJob !== expected ||
            (!canManage(state.phase) && state.phase !== 'shell-transition' && state.phase !== 'shell-welcome')) return
        const next = advanceJob(expected, 200, online)
        if (next === expected) return
        set({ mshellJob: next,
          shells: { ...state.shells, [expected.target]: next ? jobStatus(next.stage) : 'ready' },
          mshellNotices: next ? state.mshellNotices : [...state.mshellNotices.filter(id => id !== expected.target), expected.target] })
      },

      cancelMShellJob: () => {
        const state = get()
        if (!state.mshellJob || !canManage(state.phase)) return
        const { target, initial } = state.mshellJob
        set({ mshellJob: null, shells: { ...state.shells, [target]: initial } })
      },

      dismissMShellNotice: target => set(state => ({
        mshellNotices: state.mshellNotices.filter(id => id !== target),
      })),

      requestMShellSwap: target => {
        const state = get()
        if (!isShellId(target) || !canManage(state.phase) || !state.installedShellSession ||
            !state.activeShell || state.installedShellSession.shell !== state.activeShell ||
            target === state.activeShell || state.shells[target] !== 'ready' || state.mshellSwap) return false
        set({ phase: 'shell-transition', mshellSwap: {
          from: state.activeShell, target, returnPhase: returnPhase(state.phase),
          style: state.mshellStyle,
          duration: state.preferences.experienceMode === 'express' ? 2600 : 6000,
        } })
        return true
      },

      completeMShellSwap: (expected) => {
        const state = get()
        if (state.phase !== 'shell-transition' || state.mshellSwap !== expected ||
            !state.installedShellSession || state.activeShell !== expected.from ||
            state.shells[expected.target] !== 'ready') return false
        // A damaged shell has to start, and fail, before anyone can use it.
        const blocked = !!blockingFault(state.faults, expected.target)
        set({ phase: blocked ? 'shell-startup' : expected.returnPhase, powerOn: blocked ? 'post' : null, mshellSwap: null,
          installedShellSession: { ...state.installedShellSession, shell: expected.target },
          activeShell: expected.target,
          shells: { ...state.shells, [expected.from]: 'ready', [expected.target]: 'active' },
          mshellHidden: state.mshellHidden.filter(id => id !== expected.target),
          mshellNotices: state.mshellNotices.filter(id => id !== expected.target) })
        return true
      },

      activeShell: null,

      shells: { ...defaultShells },

      setShellStatus: (shell, status) =>
        set((state) => {
          if (
            state.installedShellSession !== null ||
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
          if (state.installedShellSession || state.activeShell === shell) {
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
          ...defaultRecoveryState,
          oobeProvisioningPolicy:
      createOOBEProvisioningPolicy(),
          userAccount: null,
          privacySettings: defaultPrivacySettings,
          deviceName: null,
          oobeResume: null,
          restartMode: null,
          phase: 'experience-configuration',
          bootSession: null,
          setupEdition: { ...defaultSetupEdition },
          setupInstallation: { ...defaultSetupInstallation }, setupError: { ...defaultSetupError }, setupStorage: { ...defaultSetupStorage },
          setupActivation: { ...defaultSetupActivation },
          installedLicenses: [],
          shellActivation: { ...defaultShellActivation },
          installedShellSession: null,
          mshellJob: null, mshellSwap: null, mshellNotices: [], mshellBackups: [], mshellHidden: [],
          activeShell: null,
          shells: { ...defaultShells },
        }),
    }),

    {
      name: 'wcos-refresh-system-state',

      // A full storage must not stop the simulation.
      storage: createJSONStorage(() => {
        const storage = localStorage
        return {
          getItem: key => storage.getItem(key),
          setItem: (key, value) => { try { storage.setItem(key, value) } catch { /* It is not saved. */ } },
          removeItem: key => storage.removeItem(key),
        }
      }),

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
      dellLogoVariant: mergedPreferences.dellLogoVariant === 'blue' ? 'blue' : 'white',
      accountPicture: isAccountPicture(mergedPreferences.accountPicture) ? mergedPreferences.accountPicture : null,
      userName: typeof mergedPreferences.userName === 'string' ? mergedPreferences.userName.slice(0, displayNameMaxLength) : '',
      oemProfile: isOEMProfileId(mergedPreferences.oemProfile) ? mergedPreferences.oemProfile : defaultPreferences.oemProfile,
    },
  }
},

    },
  ),
)
