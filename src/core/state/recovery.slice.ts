import { FAILED_STARTS_LIMIT, type RecoverySlice } from '../recovery'
import { createOOBEProvisioningPolicy } from '../provisioning'
import { defaultPrivacySettings } from '../account'
import { isShellPhase } from '../shell-session/shell-session.policy'
import {
  createStorageTopology, executeStorageOperation, prepareInstallationStorage, storageProfileCatalog,
} from '../storage'
import type { SetupStorageState, SystemPhase } from '../types/system.types'
import {
  defaultSetupActivation, defaultSetupEdition, defaultSetupError, defaultSetupInstallation, defaultShells,
} from './system.defaults'
import type { SystemStore } from './system.store'

export const defaultRecoveryState = {
  recoveryEntry: null, recoveryRequest: null, faults: [], failedStarts: 0, previousInstallation: null,
  powerOn: null, firmwareView: 'menu',
} satisfies Partial<SystemStore>

/* The disks as they are. An installed system always has its partitions. */
function disksOf(state: SystemStore): SetupStorageState {
  const storage = state.setupStorage
  if (storage.status === 'ready') return storage
  const topology = createStorageTopology(storage.profileId)
  const disk = topology.disks[0]
  const free = disk.regions.find(region => region.kind === 'unallocated')
  const shellId = state.installedShellSession?.shell
  if (shellId && free) {
    const result = prepareInstallationStorage(topology, { shellId, diskId: disk.id, regionId: free.id })
    if (result.success) return {
      status: 'ready', profileId: storage.profileId, topology: result.topology,
      selection: { diskId: disk.id, regionId: result.target.partitionId },
      confirmedDestination: { shellId, target: result.target, availableSectors: result.availableSectors, recommendedSatisfied: result.recommendedSatisfied },
    }
  }
  return { status: 'ready', profileId: storage.profileId, topology,
    selection: free ? { diskId: disk.id, regionId: free.id } : null, confirmedDestination: null }
}

/* The computer without the installation it had. The licenses belong to the
   device and the backups to the account, so both survive. */
function erased(state: SystemStore): Partial<SystemStore> {
  const { userAccount, deviceName, mshellBackups } = state
  return {
    previousInstallation: userAccount?.kind === 'microsoft' && deviceName && mshellBackups.length
      ? { deviceName, shells: [...mshellBackups], savedAt: Date.now() } : state.previousInstallation,
    oobeProvisioningPolicy: createOOBEProvisioningPolicy(),
    userAccount: null, privacySettings: defaultPrivacySettings, deviceName: null, oobeResume: null,
    restartMode: null, bootSession: null,
    setupEdition: { ...defaultSetupEdition }, setupInstallation: { ...defaultSetupInstallation },
    setupError: { ...defaultSetupError }, setupActivation: { ...defaultSetupActivation },
    installedShellSession: null, activeShell: null, shells: { ...defaultShells },
    mshellJob: null, mshellSwap: null, mshellNotices: [], mshellBackups: [], mshellHidden: [],
    faults: [], failedStarts: 0, recoveryRequest: null,
  }
}

function canEnter(phase: SystemPhase, state: SystemStore): boolean {
  return (isShellPhase(phase) && phase !== 'shell-transition') || phase === 'setup' || phase === 'firmware' ||
    (phase === 'boot' && state.bootSession?.context === 'installation-media')
}

export function createRecoverySlice(
  set: (partial: Partial<SystemStore>) => void,
  get: () => SystemStore,
): RecoverySlice {
  return {
    ...defaultRecoveryState,

    requestRecovery: recoveryRequest => set({ recoveryRequest }),

    enterRecovery: recoveryEntry => {
      const state = get()
      if (!canEnter(state.phase, state)) return false
      // These come from a restart; the others, from a computer already started.
      const powerOn = recoveryEntry === 'settings' || recoveryEntry === 'shift' || recoveryEntry === 'failures' ? 'post' : null
      set({ phase: 'recovery', recoveryEntry, recoveryRequest: null, failedStarts: 0, powerOn,
        mshellSwap: null, bootSession: null, setupStorage: disksOf(state) })
      return true
    },

    leaveRecovery: (to, shell) => {
      const state = get()
      if (state.phase !== 'recovery') return false
      const session = state.installedShellSession
      const base = { recoveryEntry: null, powerOn: null, firmwareView: 'menu' as const }
      if (to === 'firmware') { set({ ...base, phase: 'firmware' }); return true }
      if (!session) {
        if (to === 'shutdown') set({ ...base, phase: 'experience-configuration' })
        else if (state.recoveryEntry === 'setup') { set(base); return get().startInstallationMedia() }
        else set({ ...base, phase: 'firmware' })
        return true
      }
      if (to === 'shutdown') { set({ ...base, phase: 'shutdown' }); return true }
      // It always goes through the lock screen of the shell that starts.
      const target = shell && state.shells[shell] === 'ready' ? shell : session.shell
      set({ ...base, phase: 'shell-startup', powerOn: 'post', activeShell: target,
        installedShellSession: target === session.shell ? session : { ...session, shell: target },
        shells: { ...state.shells, [session.shell]: 'ready', [target]: 'active' } })
      return true
    },

    finishPowerOn: () => set({ powerOn: null }),

    openFirmware: (profileId, firmwareView = 'menu') => {
      const state = get()
      const media = state.phase === 'boot' && state.bootSession?.context === 'installation-media'
      if (!media && !['experience-configuration', 'shell-startup'].includes(state.phase) &&
          !(state.phase === 'recovery' && state.powerOn)) return false
      if (profileId && !Object.prototype.hasOwnProperty.call(storageProfileCatalog, profileId)) return false
      set({ phase: 'firmware', firmwareView, powerOn: null, recoveryEntry: null, ...(profileId && !state.installedShellSession ? { setupStorage: { status: 'idle' as const, profileId } } : {}) })
      return true
    },

    closeFirmware: () => {
      const state = get()
      if (state.phase !== 'firmware') return false
      // Leaving the settings restarts the computer; the menus just go on.
      if (state.installedShellSession) set({ phase: 'shell-startup', powerOn: state.firmwareView === 'setup' ? 'post' : 'loader' })
      else set({ phase: state.bootSession ? 'boot' : 'experience-configuration' })
      return true
    },

    /* Boots the Setup and leaves the disks as they are. */
    startInstallationMedia: () => {
      const state = get()
      if (state.phase !== 'firmware' && state.phase !== 'recovery') return false
      const { preferences } = state
      set({ ...(state.installedShellSession ? erased(state) : {}), phase: 'boot', recoveryEntry: null,
        setupStorage: state.setupStorage.status === 'ready' ? { ...state.setupStorage, confirmedDestination: null } : state.setupStorage,
        bootSession: { context: 'installation-media', mode: preferences.experienceMode,
          oem: preferences.oemProfile, dellLogoVariant: preferences.dellLogoVariant } })
      return true
    },

    forcePowerOff: () => {
      const state = get()
      if (state.phase !== 'shell-startup') return false
      set({ phase: 'shutdown', powerOn: null, failedStarts: state.failedStarts + 1 })
      return true
    },

    failStart: () => {
      const state = get()
      if (state.phase !== 'shell-startup') return false
      const failedStarts = state.failedStarts + 1
      if (failedStarts >= FAILED_STARTS_LIMIT) return get().enterRecovery('failures')
      set({ failedStarts, powerOn: 'post' })
      return true
    },

    simulateFault: fault => {
      const state = get()
      if (state.phase !== 'desktop' || !state.installedShellSession) return false
      set({ faults: [...state.faults.filter(item => item.shell !== fault.shell), fault] })
      return true
    },

    repairSystem: (shell, level) => {
      const state = get()
      if (state.phase !== 'recovery') return false
      const fixed = (item: typeof state.faults[number]) => item.level <= level &&
        (level >= 4 || (level === 3 ? item.shell === null : item.shell === shell))
      const faults = state.faults.filter(item => !fixed(item))
      set({ faults })
      return !faults.some(item => item.shell === shell)
    },

    operateRecoveryStorage: operation => {
      const state = get()
      const storage = disksOf(state)
      if (state.phase !== 'recovery' || storage.status !== 'ready') return { success: false, error: 'protected' }
      const region = storage.topology.disks.find(disk => disk.id === operation.diskId)?.regions
        .find(item => item.id === operation.regionId)
      if (region?.kind === 'partition' && region.partitionKind !== 'primary') return { success: false, error: 'protected' }
      const result = executeStorageOperation(storage.topology, operation)
      if (!result.success) return result
      const system = storage.confirmedDestination?.target.partitionId === operation.regionId &&
        (operation.type === 'delete' || operation.type === 'format')
      set({ ...(system ? erased(state) : {}), setupStorage: { ...storage, topology: result.topology,
        selection: { diskId: operation.diskId, regionId: result.selectedRegionId },
        confirmedDestination: system ? null : storage.confirmedDestination } })
      return result
    },

    /* The recovery image runs the Setup by itself, over the same disks. */
    reinstallSystem: () => {
      const state = get()
      const storage = disksOf(state)
      if (state.phase !== 'recovery' || storage.status !== 'ready') return false
      set({ ...erased(state), phase: 'setup', recoveryEntry: null,
        setupStorage: { ...storage, confirmedDestination: null } })
      return true
    },
  }
}
