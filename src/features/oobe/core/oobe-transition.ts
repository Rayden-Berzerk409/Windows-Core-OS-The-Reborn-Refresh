import { createContext, useContext } from 'react'

import type {
  ExperienceMode,
} from '../../../core/types/system.types'

import type { OOBEScreenId } from './oobe.types'

/* ========================================
   WCOS OOBE Screen Loading
   Windows 11 clears the page and shows a ring
   beside the previous illustration.
   ======================================== */

export interface OOBETransition {
  readonly loading: boolean
  readonly duration: number
  readonly keepsIllustration: boolean
}

export const OOBETransitionContext = createContext<OOBETransition>({
  loading: false,
  duration: 0,
  keepsIllustration: false,
})

export function useOOBETransition(): OOBETransition {
  return useContext(OOBETransitionContext)
}

const screenOrder: readonly OOBEScreenId[] = [
  'region',
  'keyboard',
  'additional-keyboard',
  'network',
  'xbox-app',
  'updates',
  'device-name',
  'usage-type',
  'feature-updates',
  'account-benefits',
  'account-email',
  'account-password',
  'local-account',
  'local-password',
  'pin-intro',
  'pin-setup',
  'controller',
  'controller-update',
  'diagnostics',
  'privacy',
  'portal-access',
  'device-role',
  'headset-fit',
  'eye-calibration',
  'gestures',
  'space-scan',
  'optional-steps',
  'restore-welcome',
  'restore-device',
  'restore-confirm',
  'personalization',
  'phone-link',
  'onedrive',
  'edge-data',
  'microsoft-365',
  'game-pass',
  'final-updates',
  'console-ready',
  'checkpoint',
]

interface LoadingProfile {
  readonly typical: number
  readonly back: number
  readonly screens: Partial<Record<OOBEScreenId, number>>
}

/* Milliseconds; screens that wait for the network take longer.
   The checkpoint hands over to the welcome cinematic at once.
   Authentic: 3-4 s as a rule, never above 6 s. Windows 11 opens
   the keyboard screens almost at once. */
const loadingProfiles: Record<ExperienceMode, LoadingProfile> = {
  authentic: {
    typical: 3400,
    back: 1500,
    screens: {
      keyboard: 1200,
      'additional-keyboard': 1200,
      network: 4000,
      updates: 3000,
      'device-name': 3000,
      'usage-type': 5200,
      'account-email': 4000,
      'pin-intro': 5000,
      privacy: 4000,
      'restore-welcome': 5000,
      'restore-confirm': 1500,
      'phone-link': 4000,
      onedrive: 4000,
      'microsoft-365': 4500,
      'game-pass': 4000,
      checkpoint: 0,
    },
  },
  express: {
    typical: 2200,
    back: 700,
    screens: {
      keyboard: 600,
      'additional-keyboard': 600,
      network: 2800,
      updates: 1400,
      'device-name': 1400,
      'usage-type': 3200,
      'restore-confirm': 700,
      checkpoint: 0,
    },
  },
}

export function resolveLoadingTime(
  from: OOBEScreenId | null,
  to: OOBEScreenId,
  mode: ExperienceMode,
): number {
  const profile = loadingProfiles[mode]

  if (
    from !== null &&
    screenOrder.indexOf(to) < screenOrder.indexOf(from)
  ) {
    return profile.back
  }

  return profile.screens[to] ?? profile.typical
}

const sharedIllustrations: readonly (readonly OOBEScreenId[])[] = [
  ['account-benefits', 'account-email', 'account-password'],
  ['local-account', 'local-password'],
  ['pin-intro', 'pin-setup'],
  ['restore-welcome', 'restore-device'],
]

export function sharesIllustration(
  from: OOBEScreenId | null,
  to: OOBEScreenId,
): boolean {
  return (
    from !== null &&
    sharedIllustrations.some(
      group => group.includes(from) && group.includes(to),
    )
  )
}
