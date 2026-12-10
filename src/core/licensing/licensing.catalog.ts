
import type { ShellId } from '../types/system.types'

import type {
  LicenseCatalogEntry,
} from './licensing.types'

/* SUPPORTED WCOS SHELLS */

export const licensedShells = [
  'windows-10x',
  'aruba',
  'scarlett',
  'oasis',
  'kiosk',
] as const satisfies readonly ShellId[]

/* DEMONSTRATION LICENSE CATALOG */

export const licenseCatalog = [
  {
    productKey: 'DEMO0-WCOS0-OMNIV-ERSAL-00001',
    license: {
      id: 'wcos-omniversal-demo',
      type: 'omniversal',
      coveredShells: licensedShells,
    },
  },

  {
    productKey: 'DEMO0-WCOS0-WIN10-SHELL-00001',
    license: {
      id: 'wcos-windows10x-demo',
      type: 'individual',
      coveredShells: ['windows-10x'],
    },
  },

  {
    productKey: 'DEMO0-WCOS0-ARUBA-SHELL-00001',
    license: {
      id: 'wcos-aruba-demo',
      type: 'individual',
      coveredShells: ['aruba'],
    },
  },

  {
    productKey: 'DEMO0-WCOS0-SCARL-SHELL-00001',
    license: {
      id: 'wcos-scarlett-demo',
      type: 'individual',
      coveredShells: ['scarlett'],
    },
  },

  {
    productKey: 'DEMO0-WCOS0-OASIS-SHELL-00001',
    license: {
      id: 'wcos-oasis-demo',
      type: 'individual',
      coveredShells: ['oasis'],
    },
  },

  {
    productKey: 'DEMO0-WCOS0-KIOSK-SHELL-00001',
    license: {
      id: 'wcos-kiosk-demo',
      type: 'individual',
      coveredShells: ['kiosk'],
    },
  },
] as const satisfies readonly LicenseCatalogEntry[]
