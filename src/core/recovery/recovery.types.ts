import type { StorageOperation, StorageOperationResult, StorageProfileId } from '../storage'
import type { ShellId } from '../types/system.types'

/* How the visitor arrived at Core Recovery WinPE. */
export type RecoveryEntry =
  | 'settings' | 'shift' | 'f8' | 'failures' | 'setup' | 'usb' | 'cloud' | 'partition'

/* What it takes to fix a problem, from the least to the most invasive. */
export type RepairLevel = 1 | 2 | 3 | 4 | 5

/* A simulated problem. Without a shell it belongs to the shared core. */
export interface SystemFault {
  readonly shell: ShellId | null
  readonly level: Exclude<RepairLevel, 5>
}

/* What a Microsoft account still keeps after a clean installation. */
export interface PreviousInstallation {
  readonly deviceName: string
  readonly shells: readonly ShellId[]
  readonly savedAt: number
}

export type RecoveryStorageResult = StorageOperationResult | { readonly success: false; readonly error: 'protected' }

export type FirmwareView = 'interrupt' | 'menu' | 'setup'

export interface RecoverySlice {
  recoveryEntry: RecoveryEntry | null
  /* The next restart ends in Core Recovery. */
  recoveryRequest: 'settings' | 'shift' | null
  faults: readonly SystemFault[]
  failedStarts: number
  previousInstallation: PreviousInstallation | null
  /* The computer goes through its own start before Windows: whole, or only
     from the boot manager when the firmware has just been left. */
  powerOn: 'post' | 'loader' | null
  firmwareView: FirmwareView
  requestRecovery: (entry: 'settings' | 'shift' | null) => void
  enterRecovery: (entry: RecoveryEntry) => boolean
  leaveRecovery: (to: 'continue' | 'shutdown' | 'firmware', shell?: ShellId) => boolean
  finishPowerOn: () => void
  openFirmware: (profileId?: StorageProfileId, view?: FirmwareView) => boolean
  closeFirmware: () => boolean
  startInstallationMedia: () => boolean
  forcePowerOff: () => boolean
  failStart: () => boolean
  simulateFault: (fault: SystemFault) => boolean
  /* True when nothing else is wrong with that shell, or with the core. */
  repairSystem: (shell: ShellId | null, level: RepairLevel) => boolean
  operateRecoveryStorage: (operation: StorageOperation) => RecoveryStorageResult
  reinstallSystem: () => boolean
}
