import { accountEmail, identityOf, localNameOf } from '../../core/account'
import {
  createOOBEProvisioningPolicy,
  resolveOfflineProvisioningPolicy,
  resolveOnlineProvisioningPolicy,
} from '../../core/provisioning'
import { useVirtualNetworkStore, createVirtualNetworkCatalog } from '../../core/network'
import { useSystemStore } from '../../core/state/system.store'

import { resolveNextOOBEScreen } from '../../features/oobe/core/oobe-navigation'
import type { ShellId } from '../../core/types/system.types'
import { useOOBEStore } from '../../features/oobe/core/oobe.store'
import { optionalStepsOf, type OOBEScreenId } from '../../features/oobe/core/oobe.types'

/* ========================================
   WCOS OOBE Development Laboratory
   Opens the real OOBE at any screen
   ======================================== */

export type LaboratoryRoute = 'online' | 'offline'

export function laboratoryScreens(
  route: LaboratoryRoute,
  shell: ShellId = 'windows-10x',
): OOBEScreenId[] {
  const screens: OOBEScreenId[] = []
  let screen: OOBEScreenId | null = 'region'

  while (screen) {
    screens.push(screen)
    screen = resolveNextOOBEScreen(screen, {
      shell,
      offline: route === 'offline',
      newDevice: true,
      optionalSteps: optionalStepsOf[shell] ?? null,
    })
  }

  return screens
}

/* Where each shell continues after the restart that names the device. */
export const screenAfterNaming = (shell: ShellId): OOBEScreenId =>
  resolveNextOOBEScreen('device-name', { shell, offline: false }) ?? 'region'

export function openLaboratoryScreen(
  requested: OOBEScreenId,
  route: LaboratoryRoute,
  shell: ShellId = 'windows-10x',
): void {
  const policy = createOOBEProvisioningPolicy()
  const system = useSystemStore.getState()

  const screens = laboratoryScreens(route, shell)
  // A screen of another shell or route would walk past the whole OOBE.
  const target = screens.includes(requested) ? requested : 'region'
  const hasAccount =
    screens.indexOf(target) >
    screens.indexOf(
      route === 'offline' ? 'local-password' : 'account-password',
    )

  const identity = identityOf(system.preferences.userName, system.preferences.displayLanguage)

  useSystemStore.setState({
    installedShellSession: null,
    mshellJob: null, mshellSwap: null, mshellNotices: [], mshellBackups: [], mshellHidden: [],
    recoveryEntry: null, recoveryRequest: null, faults: [], failedStarts: 0, previousInstallation: null, powerOn: null,
    activeShell: null,
    phase: 'oobe',
    bootSession: null,
    restartMode: null,
    // A resumed session starts without the cinematic.
    oobeResume: { point: 'start' },
    setupEdition: {
      ...system.setupEdition,
      selectedShell: shell,
      installationTarget: shell,
    },
    shells: {
      'windows-10x': 'unavailable', aruba: 'unavailable', scarlett: 'unavailable',
      oasis: 'unavailable', kiosk: 'unavailable', [shell]: 'ready',
    },
    deviceName: system.deviceName ?? 'DESKTOP-WCOSLAB',
    oobeProvisioningPolicy:
      route === 'offline'
        ? resolveOfflineProvisioningPolicy(policy, 'bypass-nro')
        : resolveOnlineProvisioningPolicy(policy),
    userAccount: !hasAccount
      ? null
      : route === 'offline'
        ? { kind: 'local', displayName: localNameOf(identity.displayName), password: null }
        : {
            kind: 'microsoft',
            displayName: identity.displayName,
            email: accountEmail('microsoft', identity.alias),
            pin: target === 'checkpoint' ? '1978' : null,
          },
  })

  const oobe = useOOBEStore.getState()
  oobe.resetSession()
  oobe.initializeSession()
  oobe.setOffline(route === 'offline')

  const network = useVirtualNetworkStore.getState()
  network.resetNetwork()
  if (route === 'online' && target === 'checkpoint') {
    const networks = createVirtualNetworkCatalog()
    const connected = networks.find(item => item.id === 'synertek-fiber-5g')
    if (connected) {
      useVirtualNetworkStore.setState({
        networks,
        selectedNetworkId: connected.id,
        connection: {
          networkId: connected.id,
          interfaceType: connected.interfaceType,
          internetAvailable: connected.internetAvailable,
          connectedAt: Date.now(),
        },
        status: 'connected',
        connectionStage: 'connected',
      })
    }
  }
  oobe.setAccountDraft({ localName: localNameOf(identity.displayName) })
  oobe.setServices({
    backup: target === 'restore-confirm' ? null : 0,
  })

  if (screens.indexOf(target) > screens.indexOf('optional-steps')) oobe.setOptionalSteps(optionalStepsOf[shell] ?? [])

  // Walking there leaves the same history a visitor would have.
  while (
    useOOBEStore.getState().currentScreen !== target &&
    oobe.next()
  );
}
