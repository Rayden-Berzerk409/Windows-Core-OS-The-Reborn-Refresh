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
  1: 'SHELL_INTEGRITY_FAILURE',
  2: 'SHELL_PACKAGE_MISSING',
  3: 'CORE_COMPONENT_CORRUPT',
  4: 'CORE_IMAGE_UNBOOTABLE',
} as const
