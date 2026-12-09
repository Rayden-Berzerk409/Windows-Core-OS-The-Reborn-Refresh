
import type {
  ShellId,
} from '../../../core/types/system.types'

import type {
  SetupShellIdentity,
} from '../../../assets/setup.assets'

/* ========================================
   WCOS — Setup Shell Identity Adapter
   ======================================== */

export const setupShellIdentityMap = {
  'windows-10x': 'windows10x',
  aruba: 'aruba',
  scarlett: 'scarlett',
  oasis: 'oasis',
  kiosk: 'kiosk',
} as const satisfies Record<
  ShellId,
  SetupShellIdentity
>

/* GLOBAL SHELL → SETUP IDENTITY */

export function getSetupShellIdentity(
  shell: ShellId,
): SetupShellIdentity {
  return setupShellIdentityMap[shell]
}

/* SETUP IDENTITY → GLOBAL SHELL */

const globalShellIdentityMap = {
  windows10x: 'windows-10x',
  aruba: 'aruba',
  scarlett: 'scarlett',
  oasis: 'oasis',
  kiosk: 'kiosk',
} as const satisfies Record<
  SetupShellIdentity,
  ShellId
>

export function getGlobalShellId(
  identity: SetupShellIdentity,
): ShellId {
  return globalShellIdentityMap[identity]
}
