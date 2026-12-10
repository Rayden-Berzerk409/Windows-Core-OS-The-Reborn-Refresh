import { isShellId } from '../shells'
import { isInstallationType, isInstallationTypeCompatible } from './installation.policy'
import type { InstallationIntent, InstallationTypeValidationResult } from './installation.types'
export function validateInstallationType(intent: InstallationIntent): InstallationTypeValidationResult {
  const { installationTarget, selectedType } = intent
  if (!isShellId(installationTarget)) return { valid: false, error: 'installation-target-required' }
  if (selectedType === null) return { valid: false, error: 'installation-type-required' }
  if (!isInstallationType(selectedType)) return { valid: false, error: 'invalid-installation-type' }
  if (!isInstallationTypeCompatible(selectedType)) return { valid: false, error: 'upgrade-unavailable' }
  return { valid: true, type: selectedType }
}
