import type { FileKind } from './recovery.store'

/* Everything that the simulated Microsoft pages offer. None of it exists. */
export interface CatalogEntry { readonly id: string; readonly name: string; readonly kind: FileKind; readonly megabytes: number }

export const images: readonly CatalogEntry[] = [
  { id: 'x64', name: 'WCOS_The_Reborn_Recovery_x64.iso', kind: 'iso', megabytes: 6420 },
  { id: 'arm64', name: 'WCOS_The_Reborn_Recovery_ARM64.iso', kind: 'iso', megabytes: 5980 },
]

export const packages: readonly CatalogEntry[] = [
  { id: 'batch', name: 'windows-core-kb5099001-x64.msu', kind: 'msu', megabytes: 684 },
  { id: 'recovery', name: 'core-recovery-winpe-kb5099014-x64.cab', kind: 'cab', megabytes: 212 },
  { id: 'scarlett', name: 'shell-scarlett-kb5099020-x64.msu', kind: 'msu', megabytes: 412 },
  { id: 'fingerprint', name: 'fingerprint-sensor-1.8.40.cab', kind: 'driver', megabytes: 18 },
]
export const fingerprintDriver = packages[3].name

export const sites = {
  home: 'edge://recovery',
  support: 'https://support.microsoft.com/windows/core-recovery',
  catalog: 'https://www.catalog.update.microsoft.com/',
  download: 'https://www.microsoft.com/software-download/windows-core-os',
  account: 'https://account.microsoft.com/devices',
} as const
