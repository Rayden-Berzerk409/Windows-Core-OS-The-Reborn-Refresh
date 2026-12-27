
/* ========================================
   WCOS Virtual Identity & Credential Framework
   Type Definitions — V1.0
   ======================================== */

export type CredentialKind =
  | 'network-password'

export interface VirtualNetworkCredential {
  readonly id: string
  readonly kind: 'network-password'
  readonly networkId: string
  readonly demonstrationPassword: string
}

export type VirtualCredential =
  VirtualNetworkCredential

export type CredentialValidationError =
  | 'credential-not-found'
  | 'credential-required'
  | 'credential-invalid'

export type CredentialValidationResult =
  | {
      readonly valid: true
      readonly credentialId: string
    }
  | {
      readonly valid: false
      readonly error: CredentialValidationError
    }
