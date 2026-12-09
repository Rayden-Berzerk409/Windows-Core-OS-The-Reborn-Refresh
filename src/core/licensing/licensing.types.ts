
import type { ShellId } from '../types/system.types'

/* ========================================
   WCOS Omniversal Licensing Architecture
   ======================================== */

export type LicenseType =
  | 'omniversal'
  | 'individual'

export type ProductKeyValidationError =
  | 'empty'
  | 'invalid-format'
  | 'unknown-key'

/* LICENSE ENTITLEMENTS */

export interface OmniversalLicense {
  readonly id: string
  readonly type: 'omniversal'
  readonly coveredShells: readonly ShellId[]
}

export interface IndividualLicense {
  readonly id: string
  readonly type: 'individual'
  readonly coveredShells: readonly [ShellId]
}

export type LicenseEntitlement =
  | OmniversalLicense
  | IndividualLicense

/* LICENSE CATALOG */

export interface LicenseCatalogEntry {
  readonly productKey: string
  readonly license: LicenseEntitlement
}

/* VALIDATION RESULTS */

export type ProductKeyValidationResult =
  | {
      valid: true
      license: LicenseEntitlement
    }
  | {
      valid: false
      error: ProductKeyValidationError
    }

/* SYSTEM ACTIVATION */

export type ActivationStatus =
  | 'unactivated'
  | 'pending'
  | 'activated'
