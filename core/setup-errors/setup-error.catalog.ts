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