import type { AuxiliaryPartitionSpec } from './storage-policy.types'
import type { PartitionStyle } from '../storage.types'
/* The recovery partition holds Core Recovery WinPE with its own browser. */
export const partitionLayoutCatalog = { gpt:[{kind:'efi',fileSystem:'fat32',sizeMiB:260},{kind:'msr',fileSystem:'none',sizeMiB:16},{kind:'recovery',fileSystem:'ntfs',sizeMiB:2048}], mbr:[{kind:'system-reserved',fileSystem:'ntfs',sizeMiB:550},{kind:'recovery',fileSystem:'ntfs',sizeMiB:2048}] } as const satisfies Record<PartitionStyle,readonly AuxiliaryPartitionSpec[]>
