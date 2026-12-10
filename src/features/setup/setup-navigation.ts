import type { SetupErrorId } from '../../core/setup-errors/setup-error.types'
import type { StorageTopology } from '../../core/storage/storage.types'

export type PreviewScreen = 'language' | 'productKey' | 'edition' |
  'installation-type' | 'setup-error' | 'partition' | 'installation-progress'

export type SetupRoute =
  | { screen: Exclude<PreviewScreen, 'setup-error'> }
  | { screen: 'setup-error'; source: 'installation' }
  | { screen: 'setup-error'; source: 'storage'; errorId: SetupErrorId }

export interface SetupNavigationState {
  route: SetupRoute
  reportedIntegrity: StorageTopology | null
}

export interface NavigationContext {
  canConfirm: boolean
  canSelectInstallation: boolean
  selectedType: 'upgrade' | 'custom' | null
  confirmedType: 'upgrade' | 'custom' | null
  installationError: SetupErrorId | null
  destinationValid: boolean
  topology: StorageTopology | null
  integrityFailed: boolean
}

export function routeForScreen(screen: PreviewScreen): SetupRoute {
  return screen === 'setup-error' ? { screen, source: 'installation' } : { screen }
}

export function resolveSetupNavigation(state: SetupNavigationState, context: NavigationContext): SetupNavigationState {
  let route = state.route
  let reportedIntegrity = state.reportedIntegrity === context.topology ? state.reportedIntegrity : null
  const screen = route.screen
  const storageError = route.screen === 'setup-error' && route.source === 'storage'
  if (screen === 'installation-type' || screen === 'setup-error' || screen === 'partition' || screen === 'installation-progress') {
    if (!context.canSelectInstallation) {
      route = routeForScreen(context.canConfirm ? 'edition' : 'productKey')
    } else if ((screen === 'partition' || screen === 'installation-progress' || storageError) && context.confirmedType !== 'custom') {
      route = routeForScreen('installation-type')
    } else if (screen === 'setup-error' && !storageError &&
      (context.installationError === null || context.selectedType !== 'upgrade' || context.confirmedType !== null)) {
      route = routeForScreen('installation-type')
    } else if (screen === 'installation-progress' && (!context.destinationValid || context.integrityFailed)) {
      route = routeForScreen('partition')
    }
  }
  if (route.screen === 'partition' && context.integrityFailed && context.topology !== null && reportedIntegrity !== context.topology) {
    reportedIntegrity = context.topology
    route = { screen: 'setup-error', source: 'storage', errorId: 'storage-integrity-failed' }
  }
  return route === state.route && reportedIntegrity === state.reportedIntegrity ? state : { route, reportedIntegrity }
}
