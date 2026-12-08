import type { InstallationCompatibilityPolicy, InstallationType } from './installation.types'
export const installationCompatibilityPolicy: InstallationCompatibilityPolicy = 'legacy'
export function isInstallationType(value: unknown): value is InstallationType {
  return value === 'upgrade' || value === 'custom'
}
export function isInstallationTypeCompatible(type: InstallationType): boolean {
  return type === 'custom'
}
