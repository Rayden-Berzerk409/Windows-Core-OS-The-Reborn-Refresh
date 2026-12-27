
import {
  getVirtualNetworkCredential,
} from './credential.catalog'

import type {
  CredentialValidationResult,
} from './credential.types'

/* ========================================
   WCOS Virtual Identity & Credential Framework
   Local Credential Validation
   ======================================== */

export function validateVirtualNetworkCredential(
  networkId: string,
  password: string,
): CredentialValidationResult {
  const credential =
    getVirtualNetworkCredential(networkId)

  if (!credential) {
    return {
      valid: false,
      error: 'credential-not-found',
    }
  }

  if (password.length === 0) {
    return {
      valid: false,
      error: 'credential-required',
    }
  }

  if (
    password !== credential.demonstrationPassword
  ) {
    return {
      valid: false,
      error: 'credential-invalid',
    }
  }

  return {
    valid: true,
    credentialId: credential.id,
  }
}
