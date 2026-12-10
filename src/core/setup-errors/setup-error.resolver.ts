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

import type { StorageErrorResolution } from '../storage-errors/storage-error.types'
export function resolveStorageSetupError(resolution: StorageErrorResolution | null): SetupErrorMetadata | null {
  return resolution?.presentation === 'setup-error' ? getSetupErrorMetadata(resolution.setupErrorId) : null
}
