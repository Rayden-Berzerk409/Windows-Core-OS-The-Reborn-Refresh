import { SECTOR_BYTES, ALIGNMENT_SECTORS, MAX_DISK_SECTORS } from './storage.constants'
export function isSectorCount(value: number): boolean { return Number.isSafeInteger(value) && value >= 0 && value <= MAX_DISK_SECTORS }
export function sectorsToBytes(sectors: number): number { if (!isSectorCount(sectors)) throw new RangeError('Invalid sector count'); return sectors * SECTOR_BYTES }
export function mibToSectors(mib: number): number { const sectors = mib * ALIGNMENT_SECTORS; if (!Number.isSafeInteger(mib) || !isSectorCount(sectors)) throw new RangeError('Invalid MiB capacity'); return sectors }
export function sectorsToMiB(sectors: number): number { return sectorsToBytes(sectors) / 2 ** 20 }
export function alignLbaUp(lba: number): number { if (!isSectorCount(lba)) throw new RangeError('Invalid LBA'); const result = Math.ceil(lba / ALIGNMENT_SECTORS) * ALIGNMENT_SECTORS; if (!isSectorCount(result)) throw new RangeError('Aligned LBA exceeds limit'); return result }
export function endLbaExclusive(region: { readonly startLba: number; readonly sectorCount: number }): number { return region.startLba + region.sectorCount }
