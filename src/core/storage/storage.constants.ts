export const SECTOR_BYTES = 512
export const ALIGNMENT_SECTORS = 2048
export const MBR_MAX_SECTORS = 2 ** 32
export const MAX_DISK_SECTORS = Math.floor(Number.MAX_SAFE_INTEGER / SECTOR_BYTES)
export const PARTITION_LIMIT = { gpt: 128, mbr: 4 } as const
