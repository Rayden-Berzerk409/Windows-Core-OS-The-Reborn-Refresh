import type { AuxiliaryPartitionSpec } from './storage-policy.types'
import type { PartitionStyle } from '../storage.types'
export const partitionLayoutCatalog = { gpt:[{kind:'efi',fileSystem:'fat32',sizeMiB:260},{kind:'msr',fileSystem:'none',sizeMiB:16},{kind:'recovery',fileSystem:'ntfs',sizeMiB:1024}], mbr:[{kind:'system-reserved',fileSystem:'ntfs',sizeMiB:550},{kind:'recovery',fileSystem:'ntfs',sizeMiB:1024}] } as const satisfies Record<PartitionStyle,readonly AuxiliaryPartitionSpec[]>
