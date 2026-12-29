import type { OOBEScreenId, OptionalStepId } from './oobe.types'

/* ========================================
   WCOS OOBE Navigation Controller
   ======================================== */

export interface OOBENavigationContext {
  /* Chosen with "I don't have internet" on the network screen. */
  readonly offline: boolean
  /* Organizations skip the personal services. */
  readonly work?: boolean
  readonly newDevice?: boolean
  /* The chosen ones, where the personal steps are optional. */
  readonly optionalSteps?: readonly OptionalStepId[] | null
}

const optionalScreens: Partial<Record<OOBEScreenId, OptionalStepId>> = {
  'restore-welcome': 'restore',
  'restore-device': 'restore',
  'restore-confirm': 'restore',
  personalization: 'personalization',
  'phone-link': 'phone-link',
  'edge-data': 'edge-data',
  'game-pass': 'game-pass',
}

export function resolveNextOOBEScreen(
  currentScreen: OOBEScreenId,
  context: OOBENavigationContext,
): OOBEScreenId | null {
  let next = resolveStep(currentScreen, context)

  while (next && context.optionalSteps) {
    const step = optionalScreens[next]
    if (!step || context.optionalSteps.includes(step)) break
    next = resolveStep(next, context)
  }

  return next
}

function resolveStep(
  currentScreen: OOBEScreenId,
  { offline, work, newDevice, optionalSteps }: OOBENavigationContext,
): OOBEScreenId | null {
  switch (currentScreen) {
    case 'region':
      return 'keyboard'
    case 'keyboard':
      return 'additional-keyboard'
    case 'additional-keyboard':
      return 'network'
    case 'network':
      return offline ? 'local-account' : 'updates'
    case 'updates':
      return 'device-name'
    case 'device-name':
      return 'usage-type'

    case 'usage-type':
      return 'feature-updates'
    case 'feature-updates':
      return work ? 'account-email' : 'account-benefits'
    case 'account-benefits':
      return 'account-email'
    case 'account-email':
      return 'account-password'
    case 'account-password':
      return 'pin-intro'
    case 'pin-intro':
      return 'pin-setup'
    case 'pin-setup':
      return 'privacy'

    case 'local-account':
      return 'local-password'
    case 'local-password':
      return 'privacy'

    case 'privacy':
      if (offline) return 'checkpoint'
      if (work) return 'final-updates'
      return optionalSteps ? 'optional-steps' : 'restore-welcome'

    case 'optional-steps':
      return 'restore-welcome'

    case 'restore-welcome':
      return 'restore-device'
    case 'restore-device':
      return newDevice ? 'restore-confirm' : 'personalization'
    case 'restore-confirm':
      return 'personalization'

    case 'personalization':
      return 'phone-link'
    case 'phone-link':
      return 'onedrive'
    case 'onedrive':
      return 'edge-data'
    case 'edge-data':
      return 'microsoft-365'
    case 'microsoft-365':
      return 'game-pass'
    case 'game-pass':
      return 'final-updates'
    case 'final-updates':
      return 'checkpoint'
    case 'checkpoint':
      return null
  }
}

/* Screens that advance on their own are never returned to with Back. */
export function isTransientOOBEScreen(
  screen: OOBEScreenId,
): boolean {
  return (
    screen === 'updates' ||
    screen === 'feature-updates' ||
    screen === 'final-updates'
  )
}

/* Once the account exists, Back no longer reaches its creation.
   Leaving the network screen offline is final too, as in Windows. */
export function isFinalOOBEScreen(
  screen: OOBEScreenId,
  offline: boolean,
): boolean {
  return (
    (offline && screen === 'network') ||
    screen === 'account-password' ||
    screen === 'local-password'
  )
}
