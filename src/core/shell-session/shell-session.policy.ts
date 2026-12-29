import type { UserAccount } from '../account'
import type { SystemPhase } from '../types/system.types'

export const shellPhases: readonly SystemPhase[] = [
  'shell-startup', 'lockscreen', 'signin', 'shell-welcome', 'desktop', 'shell-transition', 'shutdown',
]

export function isShellPhase(phase: SystemPhase): boolean {
  return shellPhases.includes(phase)
}

/** Checks only the fictional account created in this browser session. */
export function matchDemoCredential(account: UserAccount, value: string): boolean {
  const expected = account.kind === 'local' ? account.password : account.pin
  return value === (expected ?? '')
}
