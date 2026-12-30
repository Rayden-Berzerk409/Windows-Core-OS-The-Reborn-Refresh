import { create } from 'zustand'

import { useVirtualNetworkStore } from '../../../core/network'
import { keep, seal, unseal } from '../../../core/state/keep'
import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { systemInfo } from '../../shell/core/system-info'
import { readServedAddress, simulatedAddress, type DeviceAddress } from './device.address'
import {
  blinkInterval, commitId, committed, createRepositories, headOf, type Commit, type Repository,
} from './github'
import type { KioskWallpaperId } from './kiosk.assets'
import { useKioskSetup } from './kiosk.setup'
import type {
  DeviceFile, DeviceLog, DevicePage, KioskAppId, LogLevel, PerformanceSample,
  StartupAppId, UpdateItem, UpdateState,
} from './kiosk.types'

export const UPDATED_BUILD = '26337.122718'
const SAMPLES = 60
const LOGS = 120

/* What the visitor is doing on the screen. Signing out keeps it; restarting ends it. */
interface SessionData {
  active: boolean
  app: KioskAppId
  page: DevicePage
  running: readonly KioskAppId[]
  /* Address that Edge has to open; the number tells repeated requests apart. */
  request: { readonly value: string; readonly id: number } | null
  message: { readonly text: string; readonly id: number } | null
  /* Whoever leaves the assigned app proves who they are first. */
  leaving: boolean
  bootedAt: number
}

/* What stays in the device. */
interface DeviceData {
  theme: 'dark' | 'light'
  wallpaper: KioskWallpaperId
  notice: boolean
  startup: StartupAppId
  assigned: boolean
  /* The assigned app fills the screen until someone leaves it. */
  confined: boolean
  portalPassword: string
  portalOpen: boolean
  remote: boolean
  diagnostics: 'basic' | 'full'
  build: string
  address: DeviceAddress
  led: { readonly on: boolean; readonly interval: number }
  repositories: readonly Repository[]
  files: readonly DeviceFile[]
  samples: readonly PerformanceSample[]
  logs: readonly DeviceLog[]
  update: UpdateState
  /* Also updates the shells that are waiting, in one go. */
  batch: boolean
}

type Settings = Pick<DeviceData, 'theme' | 'wallpaper' | 'notice' | 'startup' | 'assigned' | 'portalPassword' |
  'portalOpen' | 'remote' | 'diagnostics' | 'address' | 'led' | 'batch' | 'files'>

interface Actions {
  set: (patch: Partial<Settings & Pick<SessionData, 'message'>>) => void
  enter: () => void
  leaveAssigned: () => void
  show: (page: DevicePage) => void
  open: (app: KioskAppId, address?: string) => void
  close: (app: KioskAppId) => void
  log: (level: LogLevel, source: string, text: string) => void
  tick: () => void
  checkUpdates: () => void
  installUpdates: () => void
  advanceUpdate: (milliseconds: number) => void
  changeRepository: (id: string, change: (repository: Repository) => Repository) => void
  commit: (id: string, title: string, body: string, paths: readonly string[], author: string) => void
  push: (id: string) => void
  endSession: () => void
  reset: () => void
}

/* It goes on after a reload without repeating the numbers it already gave. */
let counter = Date.now()
export const nextId = () => ++counter

const newSession = (): SessionData => ({
  active: false, app: 'device', page: 'home', running: ['device'], request: null,
  message: null, leaving: false, bootedAt: Date.now(),
})

const welcomeFile = (): DeviceFile => ({
  name: 'welcome.txt', at: Date.now(),
  text: 'Windows Core OS - The Reborn\r\nThis device is a simulation: its files live in this browser only.',
})

function newDevice(): DeviceData {
  const { startup, assigned, diagnostics, remote, password } = useKioskSetup.getState()
  return {
    theme: 'dark', wallpaper: 'cloud', notice: true,
    startup, assigned: assigned && startup !== 'device', confined: assigned && startup !== 'device',
    portalPassword: password, portalOpen: remote, remote: false, diagnostics,
    build: systemInfo.build, address: readServedAddress() ?? simulatedAddress,
    led: { on: true, interval: 1000 }, repositories: createRepositories(), files: [welcomeFile()],
    samples: [], logs: [], batch: true,
    update: { stage: 'idle', progress: 0, items: [], checkedAt: null, history: [] },
  }
}

const between = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
/* Percentage of processor and of memory that each app adds. */
export const appLoad: Record<KioskAppId, readonly [cpu: number, megabytes: number]> = {
  device: [2, 64], edge: [9, 312], github: [4, 186], mnist: [6, 97], update: [3, 58],
}
export const TOTAL_MEMORY = 1024

export function availableUpdates(batch: boolean): readonly UpdateItem[] {
  const { shells } = useSystemStore.getState()
  const waiting = Object.entries(shells).filter(([id, status]) => id !== 'kiosk' && status === 'ready')
  return [
    { id: 'system', megabytes: 184 }, { id: 'shell-kiosk', megabytes: 46 },
    { id: 'firmware', megabytes: 8 }, { id: 'edge', megabytes: 132 },
    ...(batch ? waiting.map(([id], index) => ({ id: `shell-${id}`, megabytes: 58 + index * 17 })) : []),
  ]
}

/* The virtual device. See what is kept at the end. */
export const useKioskStore = create<SessionData & DeviceData & Actions>()((set, get) => ({
  ...newSession(),
  ...newDevice(),

  set: patch => set(patch),

  enter: () => {
    const { active, leaving, assigned, startup, confined } = get()
    if (leaving) set({ leaving: false, confined: false, app: 'device', page: 'home' })
    else if (!active && assigned && !confined) set({ confined: true })
    if (active) return
    set({ active: true })
    if (startup !== 'device') get().open(startup)
    get().log('info', 'IoTShellInfrastructure', `Startup app: ${startup}`)
  },

  leaveAssigned: () => { if (useSystemStore.getState().lockShell()) set({ leaving: true }) },

  show: page => set({ app: 'device', page }),

  open: (app, address) => {
    const { running } = get()
    if (!running.includes(app)) get().log('info', 'AppModel-Runtime', `Activated ${app}`)
    set({
      app, running: running.includes(app) ? running : [...running, app],
      ...(address !== undefined && { request: { value: address, id: ++counter } }),
    })
  },

  close: app => {
    // An assigned app cannot be closed to reach the rest of the device.
    if (app === 'device' || get().confined) return
    get().log('info', 'AppModel-Runtime', `Terminated ${app}`)
    set(state => ({
      running: state.running.filter(item => item !== app),
      app: state.app === app ? 'device' : state.app,
      ...(app === 'edge' && { request: null }),
    }))
  },

  log: (level, source, text) => set(state => ({
    logs: [{ id: ++counter, at: Date.now(), level, source, text }, ...state.logs].slice(0, LOGS),
  })),

  tick: () => set(state => {
    const last = state.samples.at(-1)
    const load = state.running.reduce((sum, app) => sum + appLoad[app][0], state.update.stage === 'installing' ? 38 : 3)
    const memory = (state.running.reduce((sum, app) => sum + appLoad[app][1], 206) / TOTAL_MEMORY) * 100
    const online = useVirtualNetworkStore.getState().connection !== null
    const busy = state.update.stage === 'downloading' ? 5200 : state.app === 'edge' ? 160 : 14
    const noise = Math.random()
    return {
      samples: [...state.samples, {
        at: Date.now(),
        cpu: between((last?.cpu ?? load) * .55 + (load + noise * noise * 26) * .45, 1, 100),
        memory: between(memory + Math.sin(Date.now() / 9000) * 1.4, 1, 99),
        received: online ? busy * (.35 + Math.random() * .9) : 0,
        sent: online ? busy * .16 * (.3 + Math.random()) + 2 : 0,
      }].slice(-SAMPLES),
    }
  }),

  checkUpdates: () => {
    const { update } = get()
    if (update.stage !== 'idle' && update.stage !== 'available') return
    get().log('info', 'WindowsUpdateClient', 'Scan started')
    set({ update: { ...update, stage: 'searching', progress: 0, items: [] } })
  },

  installUpdates: () => {
    const { update } = get()
    if (update.stage === 'available') set({ update: { ...update, stage: 'downloading', progress: 0 } })
  },

  advanceUpdate: milliseconds => {
    const { update, batch, build, log } = get()
    const express = useSystemStore.getState().preferences.experienceMode === 'express'
    const online = useVirtualNetworkStore.getState().connection !== null
    const total = { searching: 3200, downloading: 16_000, installing: 13_000 }[update.stage as 'searching'] as number | undefined
    if (!total || (update.stage !== 'installing' && !online)) return
    const progress = Math.min(1, update.progress + milliseconds / (express ? total * .45 : total))
    if (progress < 1) return set({ update: { ...update, progress } })
    if (update.stage === 'searching') {
      const items = build === UPDATED_BUILD ? [] : availableUpdates(batch)
      log('info', 'WindowsUpdateClient', `Scan finished: ${items.length} updates`)
      set({ update: { ...update, stage: items.length ? 'available' : 'idle', progress: 0, items, checkedAt: Date.now() } })
    } else if (update.stage === 'downloading') {
      log('info', 'WindowsUpdateClient', 'Download finished')
      set({ update: { ...update, stage: 'installing', progress: 0 } })
    } else {
      log('warning', 'WindowsUpdateClient', 'Restart required')
      set({ update: { ...update, stage: 'restart', progress: 1 } })
    }
  },

  changeRepository: (id, change) => set(state => ({
    repositories: state.repositories.map(item => item.id === id ? change(item) : item),
  })),

  commit: (id, title, body, paths, author) => get().changeRepository(id, repository => {
    const files = { ...committed(repository) }
    for (const path of paths) {
      if (path in repository.files) files[path] = repository.files[path]
      else delete files[path]
    }
    const commit: Commit = { id: commitId(), title, body, author, at: Date.now(), files, pushed: false }
    return {
      ...repository,
      branches: repository.branches.map(item => item.name === repository.branch
        ? { ...item, commits: [commit, ...item.commits] } : item),
    }
  }),

  push: id => {
    get().changeRepository(id, repository => ({
      ...repository,
      branches: repository.branches.map(item => item.name === repository.branch
        ? { ...item, published: true, commits: item.commits.map(commit => ({ ...commit, pushed: true })) } : item),
    }))
    const repository = get().repositories.find(item => item.id === id)
    if (id !== 'blinky' || !repository || repository.branch !== 'main') return
    const interval = blinkInterval(headOf(repository).commits[0].files)
    if (!interval) return get().log('error', 'Blinky', 'Deployment failed: INTERVAL not found')
    set({ led: { on: true, interval } })
    get().log('info', 'Blinky', `Deployed. INTERVAL = ${interval} ms`)
  },

  endSession: () => set({ ...newSession(), logs: [], samples: [] }),
  reset: () => set({ ...newSession(), ...newDevice() }),
}))

/* The updates waiting for the restart are now part of the system. */
export function finishUpdates(): void {
  const { update } = useKioskStore.getState()
  if (update.stage !== 'restart') return
  const at = Date.now()
  useKioskStore.setState({
    build: UPDATED_BUILD,
    update: { ...update, stage: 'idle', progress: 0, items: [], history: [...update.items.map(item => ({ ...item, at })), ...update.history] },
  })
}

useSystemStore.subscribe((state, previous) => {
  // Turning the device off or restarting it ends the session of every shell.
  if (state.phase !== previous.phase && (state.phase === 'shutdown' || state.phase === 'shell-startup')) {
    useKioskStore.getState().endSession()
    if (state.activeShell === 'kiosk') useDesktopStore.getState().endSession()
  }
  if (state.installedShellSession === previous.installedShellSession) return
  // Changing the shell keeps the installation; anything else is a new one.
  if (previous.mshellSwap && !state.mshellSwap && state.installedShellSession) return
  if (previous.phase === 'recovery' && state.installedShellSession) return
  useKioskStore.getState().reset()
})

/* An update that was half done is looked for again; one that waited for the
   restart is applied by it. */
keep('kiosk', useKioskStore, ({ theme, wallpaper, notice, startup, assigned, confined, portalPassword, portalOpen, remote, diagnostics, build, led, repositories, files, batch, update }) =>
  ({ theme, wallpaper, notice, startup, assigned, confined, portalPassword, portalOpen, remote, diagnostics, build, led, repositories, files, batch, update }), {
  pack: saved => ({ ...saved, portalPassword: seal(saved.portalPassword ?? '') }),
  unpack: ({ update, ...saved }) => ({
    ...saved, portalPassword: unseal(saved.portalPassword ?? ''),
    ...(update && { update: update.stage === 'restart' ? update : { ...update, stage: 'idle' as const, progress: 0, items: [] } }),
  }),
})
