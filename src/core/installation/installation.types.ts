import type { ShellId } from '../types/system.types'
export type InstallationType = 'upgrade' | 'custom'
export type InstallationCompatibilityPolicy = 'legacy'
export interface InstallationIntent {
  installationTarget: ShellId | null
  selectedType: InstallationType | null
}
export type InstallationValidationError = 'installation-target-required' | 'installation-type-required' | 'invalid-installation-type' | 'upgrade-unavailable'
export type InstallationTypeValidationResult =
  | { valid: true; type: InstallationType }
  | { valid: false; error: InstallationValidationError }
export type InstallationRoute = 'installation-type' | 'setup-error' | 'partition'
