import { popularApps } from '../core/catalog'
import { useDesktopStore } from '../core/desktop.store'
import type { ShellAppId } from '../core/desktop.types'

export interface StartApp {
  readonly id: string
  readonly icon: string
  /* Apps without a window yet only announce themselves. */
  readonly opens?: ShellAppId
  readonly param?: string
}

/* In the order of the concept's Start menu. */
export const startApps: readonly StartApp[] = [
  { id: 'edge', icon: 'edge', opens: 'edge' },
  { id: 'mail', icon: 'mail' },
  { id: 'calendar', icon: 'calendar' },
  { id: 'photos', icon: 'photos' },
  { id: 'store', icon: 'store' },
  { id: 'explorer', icon: 'explorer', opens: 'explorer' },
  { id: 'camera', icon: 'camera' },
  { id: 'calculator', icon: 'calculator' },
  { id: 'clock', icon: 'clock' },
  { id: 'movies', icon: 'movies' },
  { id: 'notes', icon: 'notes', opens: 'notes' },
  { id: 'weather', icon: 'weather' },
  { id: 'get-started', icon: 'get-started', opens: 'get-started' },
  { id: 'snip', icon: 'snip' },
  { id: 'settings', icon: 'settings', opens: 'settings' },
]

/* Only in "Show all". */
export const extraApps: readonly StartApp[] = [
  { id: 'maps', icon: 'maps' },
]

/* Tools of the system that only the search shows. */
export const systemTools: readonly StartApp[] = [
  { id: 'run', icon: 'run', opens: 'run' },
  { id: 'winver', icon: 'winver', opens: 'winver' },
]

/* Installed from Get Started; they open their site in Edge. */
export function useInstalledApps(): readonly StartApp[] {
  const installs = useDesktopStore(state => state.installs)
  return popularApps.filter(app => installs[app.id] === 'installed')
    .map(({ id, url }) => ({ id, icon: id, opens: 'edge', param: url }))
}

export const pinnedApps = ['edge', 'explorer', 'mail'] as const

const owners: Partial<Record<ShellAppId, string>> = { note: 'notes', 'run-error': 'run' }
export const appIcon = (app: ShellAppId): string => owners[app] ?? app
