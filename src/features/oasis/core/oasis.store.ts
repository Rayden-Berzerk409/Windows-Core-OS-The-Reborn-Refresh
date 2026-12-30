import { create } from 'zustand'

import { keep } from '../../../core/state/keep'
import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../../shell/core/desktop.store'
import type { Vec3 } from '../world/math'
import type { HologramId } from '../world/models'
import type { SpaceId } from './oasis.assets'
import { useOasisSetup } from './oasis.setup'

export const oasisAppIds = ['edge', 'holograms', 'guides', 'photos', 'settings', 'mail', 'calendar', 'feedback', 'tips'] as const
export type OasisAppId = typeof oasisAppIds[number]
export type SettingsPage = 'space' | 'system' | 'voice' | 'headset' | 'account' | 'recovery' | 'about' | 'ending'

/* A window of the world. Its angles are seen from where the visitor stands. */
export interface Slate {
  readonly app: OasisAppId
  readonly yaw: number
  readonly pitch: number
  readonly distance: number
  readonly size: number
  /* It goes with the visitor instead of staying in its place. */
  readonly follow: boolean
  readonly order: number
}
export interface PlacedHologram {
  readonly id: number
  readonly model: HologramId
  readonly position: Vec3
  readonly yaw: number
  readonly size: number
  readonly bornAt: number
}
export interface Capture { readonly id: number; readonly kind: 'photo' | 'video'; readonly url: string; readonly at: number; readonly place: SpaceId }
export interface Appointment { readonly id: number; readonly day: string; readonly text: string }

export const guideParts = ['turbine-housing', 'shaft', 'bearing', 'compressor', 'nut', 'compressor-housing'] as const

interface SessionData {
  active: boolean
  start: 'closed' | 'pinned' | 'all'
  slates: readonly Slate[]
  selected: number | null
  settingsPage: SettingsPage
  /* Address that Edge has to open; the number tells repeated requests apart. */
  request: { readonly value: string; readonly id: number } | null
  /* Assembly on the table: how many parts are already in their place. */
  guide: { readonly placed: number; readonly startedAt: number } | null
  recording: boolean
  notice: { readonly text: string; readonly id: number } | null
  headset: 'none' | 'available' | 'inside'
  listening: boolean
}
interface DeviceData {
  space: SpaceId
  holograms: readonly PlacedHologram[]
  captures: readonly Capture[]
  appointments: readonly Appointment[]
  sounds: boolean
  /* The view leans a little with the pointer, as when a head moves. */
  lean: boolean
  readMail: readonly string[]
  hinted: boolean
}
type Settable = Pick<SessionData, 'start' | 'selected' | 'settingsPage' | 'recording' | 'headset' | 'listening' | 'guide'> &
  Pick<DeviceData, 'space' | 'sounds' | 'lean' | 'hinted'>

interface Actions {
  set: (patch: Partial<Settable>) => void
  enter: () => void
  open: (app: OasisAppId, yaw: number, pitch: number, detail?: { page?: SettingsPage; address?: string }) => void
  close: (app: OasisAppId) => void
  move: (app: OasisAppId, patch: Partial<Omit<Slate, 'app'>>) => void
  raise: (app: OasisAppId) => void
  tell: (text: string | null) => void
  addHologram: (model: HologramId, position: Vec3, yaw: number, size: number) => void
  changeHologram: (id: number, patch: Partial<Omit<PlacedHologram, 'id' | 'model'>>) => void
  removeHologram: (id: number) => void
  keep: (kind: Capture['kind'], url: string) => void
  discard: (id: number) => void
  appoint: (day: string, text: string) => void
  cancel: (id: number) => void
  read: (id: string) => void
  endSession: () => void
  reset: () => void
}

/* It goes on after a reload without repeating the numbers it already gave. */
let counter = Date.now()
const newSession = (): SessionData => ({
  active: false, start: 'closed', slates: [], selected: null, settingsPage: 'space', request: null,
  guide: null, recording: false, notice: null, headset: 'none', listening: false,
})
const newDevice = (): DeviceData => ({
  space: useOasisSetup.getState().place, holograms: [], captures: [], appointments: [],
  sounds: true, lean: true, readMail: [], hinted: false,
})
const highest = (slates: readonly Slate[]) => slates.reduce((top, item) => Math.max(top, item.order), 0)
export const MAX_HOLOGRAMS = 14

/* The virtual headset. See what is kept at the end. */
export const useOasisStore = create<SessionData & DeviceData & Actions>()((set, get) => ({
  ...newSession(),
  ...newDevice(),

  set: patch => set(patch),
  enter: () => { if (!get().active) set({ active: true }) },

  open: (app, yaw, pitch, detail) => {
    const { slates } = get()
    const patch = {
      start: 'closed' as const, selected: null,
      ...(detail?.page && { settingsPage: detail.page }),
      ...(detail?.address && { request: { value: detail.address, id: ++counter } }),
    }
    if (slates.some(item => item.app === app)) {
      set(patch)
      get().raise(app)
      return
    }
    set({ ...patch, slates: [...slates, { app, yaw, pitch, distance: 1.6, size: 1, follow: false, order: highest(slates) + 1 }] })
  },
  close: app => set(state => ({
    slates: state.slates.filter(item => item.app !== app),
    ...(app === 'edge' && { request: null }), ...(app === 'guides' && { guide: null }),
  })),
  move: (app, patch) => set(state => ({ slates: state.slates.map(item => item.app === app ? { ...item, ...patch } : item) })),
  raise: app => set(state => {
    const top = highest(state.slates)
    if (state.slates.find(item => item.app === app)?.order === top) return state
    return { slates: state.slates.map(item => item.app === app ? { ...item, order: top + 1 } : item) }
  }),
  tell: text => set({ notice: text ? { text, id: ++counter } : null }),

  addHologram: (model, position, yaw, size) => {
    const id = ++counter
    set(state => ({
      holograms: [...state.holograms, { id, model, position, yaw, size, bornAt: performance.now() }].slice(-MAX_HOLOGRAMS),
      selected: id,
    }))
  },
  changeHologram: (id, patch) => set(state => ({ holograms: state.holograms.map(item => item.id === id ? { ...item, ...patch } : item) })),
  removeHologram: id => set(state => ({ holograms: state.holograms.filter(item => item.id !== id), selected: null })),

  keep: (kind, url) => set(state => ({ captures: [{ id: ++counter, kind, url, at: Date.now(), place: state.space }, ...state.captures] })),
  discard: id => set(state => {
    const item = state.captures.find(capture => capture.id === id)
    if (item) URL.revokeObjectURL(item.url)
    return { captures: state.captures.filter(capture => capture.id !== id) }
  }),
  appoint: (day, text) => set(state => ({ appointments: [...state.appointments, { id: ++counter, day, text }] })),
  cancel: id => set(state => ({ appointments: state.appointments.filter(item => item.id !== id) })),
  read: id => set(state => state.readMail.includes(id) ? state : { readMail: [...state.readMail, id] }),

  endSession: () => set(state => ({ ...newSession(), headset: state.headset === 'inside' ? 'available' : state.headset })),
  reset: () => {
    get().captures.forEach(item => URL.revokeObjectURL(item.url))
    set({ ...newSession(), ...newDevice() })
  },
}))

useSystemStore.subscribe((state, previous) => {
  // Turning the headset off or restarting it ends the session of every shell.
  if (state.phase !== previous.phase && (state.phase === 'shutdown' || state.phase === 'shell-startup')) {
    useOasisStore.getState().endSession()
    if (state.activeShell === 'oasis') useDesktopStore.getState().endSession()
  }
  if (state.installedShellSession === previous.installedShellSession) return
  // Changing the shell keeps the installation; anything else is a new one.
  if (previous.mshellSwap && !state.mshellSwap && state.installedShellSession) return
  if (previous.phase === 'recovery' && state.installedShellSession) return
  useOasisStore.getState().reset()
})

/* The holograms stay where they were left. Photos and videos belong to the page
   that took them and are lost with it. */
keep('oasis', useOasisStore, ({ space, holograms, appointments, sounds, lean, readMail, hinted }) =>
  ({ space, holograms, appointments, sounds, lean, readMail, hinted }), {
  unpack: saved => ({ ...saved, holograms: saved.holograms?.map(item => ({ ...item, bornAt: 0 })) ?? [] }),
})
