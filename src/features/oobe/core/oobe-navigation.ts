import type { ShellId } from '../../../core/types/system.types'
import { optionalStepsOf, type OOBEScreenId, type OptionalStepId } from './oobe.types'

/* ========================================
   WCOS OOBE Navigation Controller
   ======================================== */

export interface OOBENavigationContext {
  readonly shell: ShellId | null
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
  onedrive: 'onedrive',
  'microsoft-365': 'microsoft-365',
  'additional-keyboard': 'additional-keyboard',
}

export function resolveNextOOBEScreen(
  currentScreen: OOBEScreenId,
  context: OOBENavigationContext,
): OOBEScreenId | null {
  const resolve = context.shell === 'scarlett' ? resolveConsoleStep
    : context.shell === 'kiosk' ? resolveDeviceStep
    : context.shell === 'oasis' ? resolveHeadsetStep : resolveStep
  const offered = context.shell && optionalStepsOf[context.shell]
  let next = resolve(currentScreen, context)

  while (next && context.optionalSteps) {
    const step = optionalScreens[next]
    if (!step || !offered?.includes(step) || context.optionalSteps.includes(step)) break
    next = resolve(next, context)
  }

  return next
}

/* The first setup of Xbox Series X|S, with the account of this OOBE. */
function resolveConsoleStep(
  currentScreen: OOBEScreenId,
  context: OOBENavigationContext,
): OOBEScreenId | null {
  const { offline } = context

  switch (currentScreen) {
    case 'keyboard':
      return 'network'
    case 'network':
      return offline ? 'local-account' : 'xbox-app'
    case 'xbox-app':
      return 'updates'
    case 'device-name':
      return 'account-benefits'
    case 'pin-setup':
      return 'feature-updates'
    case 'feature-updates':
    case 'local-password':
      return 'controller'
    case 'controller':
      return 'controller-update'
    case 'controller-update':
      return 'privacy'
    case 'privacy':
      return offline ? 'console-ready' : 'game-pass'
    case 'game-pass':
      return 'optional-steps'
    case 'microsoft-365':
      return 'additional-keyboard'
    case 'additional-keyboard':
      return 'final-updates'
    case 'final-updates':
      return 'console-ready'
    case 'console-ready':
      return 'checkpoint'
    default:
      return resolveStep(currentScreen, context)
  }
}

/* The first start of Windows 10 IoT Core: how the device is watched, who may
   administer it and what it is for. */
function resolveDeviceStep(
  currentScreen: OOBEScreenId,
  context: OOBENavigationContext,
): OOBEScreenId | null {
  switch (currentScreen) {
    case 'keyboard':
      return 'network'
    case 'pin-setup':
    case 'local-password':
      return 'diagnostics'
    case 'diagnostics':
      return 'privacy'
    case 'privacy':
      return 'portal-access'
    case 'portal-access':
      return 'device-role'
    case 'device-role':
      if (context.offline) return 'checkpoint'
      return context.work ? 'final-updates' : 'optional-steps'
    case 'game-pass':
      return 'additional-keyboard'
    case 'additional-keyboard':
      return 'final-updates'
    default:
      return resolveStep(currentScreen, context)
  }
}

/* The first start of HoloLens 2: how it is worn, how it sees the eyes, how the
   hands work and which space it recognizes. */
function resolveHeadsetStep(
  currentScreen: OOBEScreenId,
  context: OOBENavigationContext,
): OOBEScreenId | null {
  switch (currentScreen) {
    case 'region':
      return 'headset-fit'
    case 'headset-fit':
      return 'eye-calibration'
    case 'eye-calibration':
      return 'keyboard'
    case 'keyboard':
      return 'network'
    case 'privacy':
      return 'gestures'
    case 'gestures':
      return 'space-scan'
    case 'space-scan':
      if (context.offline) return 'checkpoint'
      return context.work ? 'final-updates' : 'optional-steps'
    case 'game-pass':
      return 'additional-keyboard'
    case 'additional-keyboard':
      return 'final-updates'
    default:
      return resolveStep(currentScreen, context)
  }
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
    default:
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
