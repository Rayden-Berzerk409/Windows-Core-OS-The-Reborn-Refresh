import type { RegionalPreferences, KeyboardLayout } from '../regional'
import type { VirtualNetworkConnection } from '../network'
import type { ShellId } from '../types/system.types'
import type { OOBEServiceChoices } from '../../features/oobe/core/oobe.types'

/** Handover of the OOBE. It never carries credentials. */
export interface ShellHandover {
  readonly regional: RegionalPreferences
  readonly additionalKeyboardLayouts: readonly KeyboardLayout[]
  readonly offline: boolean
  readonly services: OOBEServiceChoices
  readonly connection: VirtualNetworkConnection | null
}

export interface InstalledShellSession extends ShellHandover {
  readonly shell: ShellId
}
