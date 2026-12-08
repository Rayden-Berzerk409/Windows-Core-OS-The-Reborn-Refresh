import type {
  InstallationType,
} from '../../../core/installation'

export type InstallationTypeIconId =
  | 'upgrade'
  | 'storage'

export interface InstallationTypeMetadata {
  readonly id: InstallationType
  readonly icon: InstallationTypeIconId
  readonly titleKey: string
  readonly descriptionKey: string
  readonly displayOrder: number
}

export const installationTypeCatalog = {
  upgrade: {
    id: 'upgrade',
    icon: 'upgrade',
    titleKey: 'installationType.options.upgrade.title',
    descriptionKey:
      'installationType.options.upgrade.description',
    displayOrder: 0,
  },

  custom: {
    id: 'custom',
    icon: 'storage',
    titleKey: 'installationType.options.custom.title',
    descriptionKey:
      'installationType.options.custom.description',
    displayOrder: 1,
  },
} as const satisfies Record<
  InstallationType,
  InstallationTypeMetadata
>

export const installationTypeMetadataList:
  readonly InstallationTypeMetadata[] =
    Object.values(installationTypeCatalog)
      .sort((a, b) => a.displayOrder - b.displayOrder)

export function getInstallationTypeMetadata(
  type: InstallationType,
): InstallationTypeMetadata {
  return installationTypeCatalog[type]
}