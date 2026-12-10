import type {
  SetupErrorId,
  SetupErrorMetadata,
} from './setup-error.types'

export const setupErrorCatalog = {
  'upgrade-unavailable': {
    id: 'upgrade-unavailable',
    category: 'compatibility',
    severity: 'warning',
    recoverable: true,

    localization: {
      title: 'errors.upgradeUnavailable.title',
      subtitle: 'errors.upgradeUnavailable.subtitle',
      description: 'errors.upgradeUnavailable.description',
    },

    recovery: {
      action: 'back',
      destination: 'installation-type',
    },
  },
  'partition-provisioning-failed': {
    id: 'partition-provisioning-failed',
    category: 'storage',
    severity: 'error',
    recoverable: true,
    localization: {
      title: 'errors.partitionProvisioningFailed.title',
      subtitle: 'errors.partitionProvisioningFailed.subtitle',
      description: 'errors.partitionProvisioningFailed.description',
    },
    recovery: { action: 'back', destination: 'partition' },
  },
  'storage-integrity-failed': {
    id: 'storage-integrity-failed',
    category: 'storage',
    severity: 'error',
    recoverable: true,
    localization: {
      title: 'errors.storageIntegrityFailed.title',
      subtitle: 'errors.storageIntegrityFailed.subtitle',
      description: 'errors.storageIntegrityFailed.description',
    },
    recovery: { action: 'back', destination: 'partition' },
  },
} as const satisfies Record<
  SetupErrorId,
  SetupErrorMetadata
>

export const setupErrorMetadataList:
  readonly SetupErrorMetadata[] =
    Object.values(setupErrorCatalog)

export function isSetupErrorId(
  value: unknown,
): value is SetupErrorId {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(
      setupErrorCatalog,
      value,
    )
  )
}

export function getSetupErrorMetadata(
  errorId: SetupErrorId,
): SetupErrorMetadata {
  return setupErrorCatalog[errorId]
}