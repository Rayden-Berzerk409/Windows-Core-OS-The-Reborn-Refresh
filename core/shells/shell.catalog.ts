
import type {
  ShellId,
} from '../types/system.types'

import type {
  ShellMetadata,
} from './shell.types'

/* ========================================
   WCOS — Global Shell Metadata Catalog
   ======================================== */

export const shellCatalog = {
  'windows-10x': {
    id: 'windows-10x',

    name: 'Windows 10X',
    shortName: 'Windows 10X',

    category: 'personal-computing',
    architecture: 'x64',

    icon: 'desktop',

    descriptionKey: 'shells:descriptions.windows10x',

    displayOrder: 0,
  },

  aruba: {
    id: 'aruba',

    name: 'Windows Core OS Aruba',
    shortName: 'Aruba',

    category: 'interactive-collaboration',
    architecture: 'x64',

    icon: 'board',

    descriptionKey: 'shells:descriptions.aruba',

    displayOrder: 1,
  },

  scarlett: {
    id: 'scarlett',

    name: 'Windows Core OS Scarlett',
    shortName: 'Scarlett',

    category: 'gaming',
    architecture: 'x64',

    icon: 'games',

    descriptionKey: 'shells:descriptions.scarlett',

    displayOrder: 2,
  },

  oasis: {
    id: 'oasis',

    name: 'Windows Core OS Oasis',
    shortName: 'Oasis',

    category: 'mixed-reality',
    architecture: 'x64',

    icon: 'mixed-reality',

    descriptionKey: 'shells:descriptions.oasis',

    displayOrder: 3,
  },

  kiosk: {
    id: 'kiosk',

    name: 'Windows Core OS Kiosk',
    shortName: 'Kiosk',

    category: 'dedicated-device',
    architecture: 'x64',

    icon: 'tablet',

    descriptionKey: 'shells:descriptions.kiosk',

    displayOrder: 4,
  },
} as const satisfies Record<ShellId, ShellMetadata>

/* SHELL METADATA COLLECTION */

export const shellMetadataList:
  readonly ShellMetadata[] =
    Object.values(shellCatalog).sort(
      (a, b) => a.displayOrder - b.displayOrder,
    )

/* METADATA RESOLVER */

export function getShellMetadata(
  shell: ShellId,
): ShellMetadata {
  return shellCatalog[shell]
}

/* SHELL ID VALIDATION */

export function isShellId(
  value: unknown,
): value is ShellId {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(
      shellCatalog,
      value,
    )
  )
}
