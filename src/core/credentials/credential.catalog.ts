
import type {
  VirtualNetworkCredential,
} from './credential.types'

/* ========================================
   WCOS Virtual Identity & Credential Framework
   Public Demonstration Credential Catalog

   WARNING:
   All credentials in this catalog are fictional.
   They are public demonstration values and
   must never be treated as real secrets.
   ======================================== */

export const virtualNetworkCredentialCatalog:
  readonly VirtualNetworkCredential[] = [
    {
      id: 'vicf-net-001',
      kind: 'network-password',
      networkId: 'synertek-fiber-5g',
      demonstrationPassword:
        'Synertek-Fiber5G-2026',
    },
    {
      id: 'vicf-net-002',
      kind: 'network-password',
      networkId: 'wcos-development',
      demonstrationPassword:
        'WCOS-DevNet-2026',
    },
    {
      id: 'vicf-net-003',
      kind: 'network-password',
      networkId: 'synertek-fiber-24g',
      demonstrationPassword:
        'Synertek-Fiber24-2026',
    },
  ]

export function getVirtualNetworkCredential(
  networkId: string,
): VirtualNetworkCredential | undefined {
  return virtualNetworkCredentialCatalog.find(
    (credential) =>
      credential.networkId === networkId,
  )
}
