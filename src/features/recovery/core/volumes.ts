import type { StorageRegion, StorageTopology } from '../../../core/storage'

/* WinPE gives letters to the disks in their order, and skips its own. */
const letters = ['C', 'D', 'F', 'G', 'I', 'J', 'K', 'L', 'M', 'N']

export function lettersOf(topology: StorageTopology): ReadonlyMap<string, string> {
  const primary = topology.disks.flatMap(disk => [...disk.regions].sort((a, b) => a.startLba - b.startLba))
    .filter(region => region.kind === 'partition' && region.partitionKind === 'primary' && region.fileSystem === 'ntfs')
  return new Map(primary.slice(0, letters.length).map((region, index) => [region.id, letters[index]]))
}

export const visibleRegions = (regions: readonly StorageRegion[]) =>
  [...regions].sort((a, b) => a.startLba - b.startLba).filter(region => region.kind !== 'reserved')
