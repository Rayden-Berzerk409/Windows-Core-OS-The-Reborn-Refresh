import type { InstallationRoute, InstallationTypeValidationResult } from './installation.types'
export function resolveInstallationRoute(result: InstallationTypeValidationResult): InstallationRoute {
  if (result.valid) return 'partition'
  if (result.error === 'upgrade-unavailable') return 'setup-error'
  return 'installation-type'
}
