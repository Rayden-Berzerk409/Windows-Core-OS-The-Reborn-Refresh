import { sectorsToMiB } from '../../../core/storage/storage.units'
import { formatRegionalNumber } from '../../../core/regional/regional.formatters'
import type { RegionalFormat } from '../../../core/regional/regional.types'

export function formatStorageCapacity(sectors: number, region: RegionalFormat): string {
  const mib = sectorsToMiB(sectors)
  const unit = mib >= 2 ** 20 ? 'TB' : mib >= 1024 ? 'GB' : 'MB'
  const amount = mib / (unit === 'TB' ? 2 ** 20 : unit === 'GB' ? 1024 : 1)
  const options = { minimumFractionDigits: 0, maximumFractionDigits: 2 }
  if (mib > 0 && mib < 0.01) return `< ${formatRegionalNumber(0.01, region, options)} MB`
  return `${formatRegionalNumber(amount, region, options)} ${unit}`
}
