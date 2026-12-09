import type { FirmwareMode, PartitionStyle } from '../storage.types'
export function isFirmwareCompatible(firmware: FirmwareMode, style: PartitionStyle): boolean { return (firmware === 'uefi' && style === 'gpt') || (firmware === 'legacy-bios' && style === 'mbr') }
