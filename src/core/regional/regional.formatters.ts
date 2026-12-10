
import type {
  RegionalFormat,
} from './regional.types'

import {
  regionalFormatCatalog,
} from './regional.catalog'

/* ========================================
   WCOS Regional Formatting Engine
   ======================================== */

export function formatRegionalNumber(
  value: number,
  region: RegionalFormat,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(
    region,
    options,
  ).format(value)
}

export function formatRegionalCurrency(
  value: number,
  region: RegionalFormat,
  currency?: string,
): string {
  const regionalEntry =
    regionalFormatCatalog.find(
      (entry) => entry.id === region,
    )

  return new Intl.NumberFormat(region, {
    style: 'currency',
    currency:
      currency ??
      regionalEntry?.currency ??
      'USD',
  }).format(value)
}

export function formatRegionalDate(
  value: Date | number,
  region: RegionalFormat,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: 'long',
  },
): string {
  return new Intl.DateTimeFormat(region, {
    ...options,
    timeZone,
  }).format(value)
}

export function formatRegionalTime(
  value: Date | number,
  region: RegionalFormat,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
  },
): string {
  return new Intl.DateTimeFormat(region, {
    ...options,
    timeZone,
  }).format(value)
}
