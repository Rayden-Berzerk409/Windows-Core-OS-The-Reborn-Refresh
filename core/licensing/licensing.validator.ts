
import type { ShellId } from '../types/system.types'

import {
  licenseCatalog,
  licensedShells,
} from './licensing.catalog'

import type {
  LicenseEntitlement,
  ProductKeyValidationResult,
} from './licensing.types'

/* ========================================
   WCOS Product Key Validation Engine
   ======================================== */

export const PRODUCT_KEY_LENGTH = 25

export const PRODUCT_KEY_FORMATTED_LENGTH = 29

export const PRODUCT_KEY_PATTERN =
  /^[A-Z0-9]{5}(?:-[A-Z0-9]{5}){4}$/

/* PRODUCT KEY NORMALIZATION */

export function normalizeProductKey(
  value: string,
): string {
  return value
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
}

/* PRODUCT KEY FORMATTING */

export function formatProductKey(
  value: string,
): string {
  const normalized = normalizeProductKey(value)
    .slice(0, PRODUCT_KEY_LENGTH)

  return normalized
    .match(/.{1,5}/g)
    ?.join('-') ?? ''
}

/* STRUCTURAL VALIDATION */

export function isValidProductKeyFormat(
  value: string,
): boolean {
  return PRODUCT_KEY_PATTERN.test(value)
}

/* LICENSE RECOGNITION */

export function validateProductKey(
  value: string,
): ProductKeyValidationResult {
  if (value.trim() === '') {
    return {
      valid: false,
      error: 'empty',
    }
  }

  const normalized = normalizeProductKey(value)

  if (
    normalized.length !== PRODUCT_KEY_LENGTH ||
    /[^a-zA-Z0-9\s-]/.test(value)
  ) {
    return {
      valid: false,
      error: 'invalid-format',
    }
  }

  const formatted = formatProductKey(normalized)

  if (!isValidProductKeyFormat(formatted)) {
    return {
      valid: false,
      error: 'invalid-format',
    }
  }

  const entry = licenseCatalog.find(
    (item) => item.productKey === formatted,
  )

  if (!entry) {
    return {
      valid: false,
      error: 'unknown-key',
    }
  }

  return {
    valid: true,
    license: entry.license,
  }
}

/* SHELL ENTITLEMENT VERIFICATION */

export function isShellLicensed(
  license: LicenseEntitlement | null,
  shell: ShellId,
): boolean {
  if (!license) {
    return false
  }

  return license.coveredShells.some(
    (coveredShell) => coveredShell === shell,
  )
}

/* INSTALLATION EDITION AVAILABILITY */

export function getAvailableInstallationShells(
  license: LicenseEntitlement | null,
): readonly ShellId[] {
  if (!license) {
    return licensedShells
  }

  return licensedShells.filter(
    (shell) => isShellLicensed(license, shell),
  )
}
