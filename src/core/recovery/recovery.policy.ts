import type { ShellId } from '../types/system.types'
import type { SystemFault } from './recovery.types'

/* Like Windows, the third failed start in a row calls the automatic repair. */
export const FAILED_STARTS_LIMIT = 3

export const recoveryVersion = { shipped: '26337.1200', updated: '26337.1318' } as const

/* The problem that keeps a shell from starting: the core first. */
export function blockingFault(faults: readonly SystemFault[], shell: ShellId | null): SystemFault | null {
  return faults.find(fault => fault.shell === null) ?? faults.find(fault => fault.shell === shell) ?? null
}

export const stopCodes = {
  1: 'SHELL_INTEGRITY_FAILURE (0x2C1)',
  2: 'SHELL_PACKAGE_MISSING (0x2C2)',
  3: 'CORE_COMPONENT_CORRUPT (0x2C3)',
  4: 'CORE_IMAGE_UNBOOTABLE (0x2C4)',
} as const

/* An Xbox names its startup errors with a code and two values of the system. */
export const consoleCodes = {
  1: 'E200 000000EF 8B051009',
  2: 'E102 00000C01 80070003',
  3: 'E106 00000C08 80070570',
  4: 'E105 00000C0F C000000F',
} as const
