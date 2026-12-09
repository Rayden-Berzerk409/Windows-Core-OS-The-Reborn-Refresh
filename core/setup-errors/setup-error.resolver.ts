import type {
  InstallationTypeValidationResult,
} from '../installation'

import {
  getSetupErrorMetadata,
  isSetupErrorId,
} from './setup-error.catalog'

import type {
  SetupErrorId,
  SetupErrorMetadata,
} from './setup-error.types'

export function resolveSetupError(
  errorId: unknown,
): SetupErrorMetadata | null {
  if (!isSetupErrorId(errorId)) {
    return null
  }

  return getSetupErrorMetadata(errorId)
}

export function resolveInstallationSetupErrorId(
  result: InstallationTypeValidationResult,
): SetupErrorId | null {
  if (result.valid) {
    return null
  }

  switch (result.error) {
    case 'upgrade-unavailable':
      return 'upgrade-unavailable'

    default:
      return null
  }
}

export function resolveInstallationSetupError(
  result: InstallationTypeValidationResult,
): SetupErrorMetadata | null {
  const errorId =
    resolveInstallationSetupErrorId(result)

  if (errorId === null) {
    return null
  }

  return getSetupErrorMetadata(errorId)
}