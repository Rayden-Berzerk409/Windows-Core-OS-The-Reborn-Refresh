
import type {
  OOBEOfflineActivationSource,
  OOBEProvisioningPolicy,
} from './provisioning.types'

import {
  defaultOOBEProvisioningPolicy,
} from './provisioning.defaults'

/* ========================================
   WCOS Provisioning Policy
   Policy Resolution
   ======================================== */

export function createOOBEProvisioningPolicy():
  OOBEProvisioningPolicy {
  return {
    ...defaultOOBEProvisioningPolicy,
  }
}

export function resolveOnlineProvisioningPolicy(
  current: OOBEProvisioningPolicy,
): OOBEProvisioningPolicy {
  if (current.bypassNROEnabled) {
    return current
  }

  return {
    mode: 'online',
    bypassNROEnabled: false,
    offlineActivationSource: null,
  }
}

export function resolveOfflineProvisioningPolicy(
  current: OOBEProvisioningPolicy,
  source: OOBEOfflineActivationSource,
): OOBEProvisioningPolicy {
  if (current.bypassNROEnabled) {
    return current
  }

  if (source === 'bypass-nro') {
    return {
      mode: 'offline',
      bypassNROEnabled: true,
      offlineActivationSource: 'bypass-nro',
    }
  }

  return {
    mode: 'offline',
    bypassNROEnabled: false,
    offlineActivationSource: 'express',
  }
}

export function shouldBypassNetworkConfiguration(
  policy: OOBEProvisioningPolicy,
): boolean {
  return policy.bypassNROEnabled
}

export function shouldDeferSystemUpdates(
  policy: OOBEProvisioningPolicy,
): boolean {
  return policy.mode === 'offline'
}

export function requiresLocalAccount(
  policy: OOBEProvisioningPolicy,
): boolean {
  return policy.mode === 'offline'
}
