import { accountEmail, defaultIdentity } from '../../core/account'
import {
  createOOBEProvisioningPolicy,
  resolveOfflineProvisioningPolicy,
  resolveOnlineProvisioningPolicy,
} from '../../core/provisioning'
import { useSystemStore } from '../../core/state/system.store'

import { resolveNextOOBEScreen } from '../../features/oobe/core/oobe-navigation'
import { useOOBEStore } from '../../features/oobe/core/oobe.store'
import type { OOBEScreenId } from '../../features/oobe/core/oobe.types'

/* ========================================
   WCOS OOBE Development Laboratory
   Opens the real OOBE at any screen
   ======================================== */

export type LaboratoryRoute = 'online' | 'offline'

export function laboratoryScreens(
  route: LaboratoryRoute,
): OOBEScreenId[] {
  const screens: OOBEScreenId[] = []
  let screen: OOBEScreenId | null = 'region'

  while (screen) {
    screens.push(screen)
    screen = resolveNextOOBEScreen(screen, {
      offline: route === 'offline',
      newDevice: true,
    })
  }

  return screens
}

export function openLaboratoryScreen(
  target: OOBEScreenId,
  route: LaboratoryRoute,
): void {
  const policy = createOOBEProvisioningPolicy()
  const system = useSystemStore.getState()

  const screens = laboratoryScreens(route)
  const hasAccount =
    screens.indexOf(target) >
    screens.indexOf(
      route === 'offline' ? 'local-password' : 'account-password',
    )

  useSystemStore.setState({
    phase: 'oobe',
    bootSession: null,
    restartMode: null,
    // A resumed session starts without the cinematic.
    oobeResume: { point: 'start' },
    setupEdition: {
      ...system.setupEdition,
      selectedShell: 'windows-10x',
      installationTarget: 'windows-10x',
    },
    shells: { ...system.shells, 'windows-10x': 'ready' },
    deviceName: system.deviceName ?? 'DESKTOP-WCOSLAB',
    oobeProvisioningPolicy:
      route === 'offline'
        ? resolveOfflineProvisioningPolicy(policy, 'bypass-nro')
        : resolveOnlineProvisioningPolicy(policy),
    userAccount: !hasAccount
      ? null
      : route === 'offline'
        ? { kind: 'local', displayName: 'Phantom', password: null }
        : {
            kind: 'microsoft',
            displayName: defaultIdentity.displayName,
            email: accountEmail('microsoft', defaultIdentity.alias),
            pin: null,
          },
  })

  const oobe = useOOBEStore.getState()
  oobe.resetSession()
  oobe.initializeSession()
  oobe.setOffline(route === 'offline')
  oobe.setAccountDraft({ localName: 'Phantom' })
  oobe.setServices({
    backup: target === 'restore-confirm' ? null : 0,
  })

  // Walking there leaves the same history a visitor would have.
  while (
    useOOBEStore.getState().currentScreen !== target &&
    oobe.next()
  );
}
