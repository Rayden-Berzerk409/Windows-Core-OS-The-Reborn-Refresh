import { create } from 'zustand'

import { keep } from '../../../core/state/keep'
import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../../shell/core/desktop.store'
import type { WallpaperId } from './aruba.assets'
import {
  emptyBoard, type ArubaAppId, type ArubaDocument, type Board, type DocumentAppId,
} from './aruba.types'

export type StartPage = 'home' | 'all' | 'mine'
export type ArubaPanel = 'quick' | 'notifications' | 'calendar'
export type ArubaNoticeKind = 'saved' | 'ready'

export interface ArubaWindow {
  readonly app: ArubaAppId
  /* What it has to show; the number tells repeated requests apart. */
  readonly request: { readonly value: string; readonly id: number } | null
}

export interface ArubaNotice {
  readonly id: number
  readonly kind: ArubaNoticeKind
  readonly name: string
}

/* Everything done while the room is in use. Ending the session deletes it. */
interface SessionData {
  windows: readonly ArubaWindow[]
  /* The app that fills the screen, or the two that share it. */
  left: ArubaAppId | null
  right: ArubaAppId | null
  ratio: number
  /* The right half shows Start to choose the second app. */
  picking: boolean
  documents: readonly ArubaDocument[]
  opened: Readonly<Partial<Record<DocumentAppId, string>>>
  installs: Readonly<Record<string, 'installing' | 'installed'>>
  notices: readonly ArubaNotice[]
  start: StartPage | null
  panel: ArubaPanel | null
  /* Seconds left to answer, or the cleaning screen. */
  ending: number | 'cleaning' | null
  active: boolean
}

/* What stays in the room, and in the account of whoever used it. */
interface RoomData {
  theme: 'dark' | 'light'
  wallpaper: WallpaperId
  /* Minutes without touching the screen; 0 never ends the session. */
  autoEnd: number
  cloud: readonly ArubaDocument[]
  /* Board of whoever draws without signing in. */
  guest: Board | null
  /* App chosen in Welcome, opened after signing in. */
  pending: { readonly app: ArubaAppId; readonly value?: string } | null
}

interface Actions {
  update: (patch: Partial<Pick<SessionData, 'start' | 'panel' | 'ending' | 'ratio' | 'picking'> &
    Pick<RoomData, 'theme' | 'wallpaper' | 'autoEnd' | 'guest' | 'pending'>>) => void
  enter: (guestName: string) => void
  open: (app: ArubaAppId, value?: string) => void
  close: (app: ArubaAppId) => void
  show: (app: ArubaAppId | null) => void
  split: (app: ArubaAppId) => void
  addDocument: (document: ArubaDocument) => void
  openDocument: (document: ArubaDocument) => void
  leaveDocument: (app: DocumentAppId) => void
  editDocument: (id: string, patch: Partial<Pick<ArubaDocument, 'name' | 'content'>>) => void
  save: (ids: readonly string[]) => void
  install: (id: string) => void
  dismiss: (id: number) => void
  endSession: () => void
  reset: () => void
}

const emptySession = (): SessionData => ({
  windows: [], left: null, right: null, ratio: .5, picking: false,
  documents: [], opened: {}, installs: {}, notices: [],
  start: null, panel: null, ending: null, active: false,
})

const newRoom = (): RoomData => ({
  theme: 'dark', wallpaper: 'wave', autoEnd: 15, cloud: [], guest: null, pending: null,
})

/* It goes on after a reload without repeating the numbers it already gave. */
let counter = Date.now()
export const nextId = (kind: string) => `${kind}-${++counter}`

export const isUnsaved = (item: ArubaDocument) => item.savedAt === null || item.savedAt < item.updatedAt

/* Session of the virtual board. See what is kept at the end. */
export const useArubaStore = create<SessionData & RoomData & Actions>()((set, get) => ({
  ...emptySession(),
  ...newRoom(),

  update: patch => set(patch),

  enter: guestName => {
    const { active, guest, pending } = get()
    if (!active) set({ ...emptySession(), active: true, start: pending ? null : 'home' })
    // Whoever signs in while drawing keeps the board.
    if (guest?.items.length) {
      get().addDocument({
        id: nextId('whiteboard'), app: 'whiteboard', name: guestName, content: guest,
        updatedAt: Date.now(), savedAt: null,
      })
      if (!pending) get().open('whiteboard')
    }
    if (pending) get().open(pending.app, pending.value)
    set({ guest: null, pending: null })
  },

  open: (app, value) => {
    const { windows, left, picking } = get()
    const request = value === undefined ? null : { value, id: ++counter }
    set({
      windows: windows.some(item => item.app === app)
        ? windows.map(item => item.app === app && request ? { ...item, request } : item)
        : [...windows, { app, request }],
      ...(picking && left && left !== app ? { right: app } : { left: app, right: null }),
      picking: false, start: null, panel: null,
    })
  },

  close: app => set(state => {
    const windows = state.windows.filter(item => item.app !== app)
    const left = state.left === app ? state.right : state.left
    const opened = Object.fromEntries(Object.entries(state.opened).filter(([id]) => id !== app))
    return {
      windows, left, opened, picking: false,
      right: state.left === app || state.right === app ? null : state.right,
    }
  }),

  show: app => set({ left: app, right: null, picking: false, start: null, panel: null }),

  split: app => set({ left: app, right: null, picking: true, ratio: .5, start: null, panel: null }),

  addDocument: document => set(state => ({
    documents: [document, ...state.documents],
    opened: { ...state.opened, [document.app]: document.id },
  })),

  openDocument: document => {
    set(state => ({
      documents: state.documents.some(item => item.id === document.id)
        ? state.documents : [document, ...state.documents],
      opened: { ...state.opened, [document.app]: document.id },
    }))
    get().open(document.app)
  },

  leaveDocument: app => set(state => ({
    opened: Object.fromEntries(Object.entries(state.opened).filter(([id]) => id !== app)),
  })),

  editDocument: (id, patch) => set(state => ({
    documents: state.documents.map(item => item.id === id
      ? { ...item, ...patch, updatedAt: Date.now() } as ArubaDocument : item),
  })),

  save: ids => set(state => {
    const savedAt = Date.now()
    const copies = state.documents.filter(item => ids.includes(item.id))
      .map(item => ({ ...item, savedAt }))
    if (!copies.length) return state
    return {
      documents: state.documents.map(item => copies.find(copy => copy.id === item.id) ?? item),
      cloud: [...copies, ...state.cloud.filter(item => !ids.includes(item.id))],
      notices: [...copies.map(copy => ({ id: ++counter, kind: 'saved' as const, name: copy.name })), ...state.notices],
    }
  }),

  install: id => {
    if (get().installs[id]) return
    set(state => ({ installs: { ...state.installs, [id]: 'installing' } }))
    window.setTimeout(() => set(state =>
      state.installs[id] ? { installs: { ...state.installs, [id]: 'installed' } } : state), 2600)
  },

  dismiss: id => set(state => ({ notices: state.notices.filter(item => item.id !== id) })),

  endSession: () => set({ ...emptySession(), guest: null, pending: null }),

  reset: () => set({ ...emptySession(), ...newRoom() }),
}))

export const guestBoard = () => useArubaStore.getState().guest ?? emptyBoard

useSystemStore.subscribe((state, previous) => {
  // Turning the computer off or restarting it ends the session of every shell.
  if (state.phase !== previous.phase && (state.phase === 'shutdown' || state.phase === 'shell-startup')) {
    useArubaStore.getState().endSession()
    if (state.activeShell === 'aruba') useDesktopStore.getState().endSession()
  }
  if (state.installedShellSession === previous.installedShellSession) return
  // Changing the shell keeps the installation; anything else is a new one.
  if (previous.mshellSwap && !state.mshellSwap && state.installedShellSession) return
  if (previous.phase === 'recovery' && state.installedShellSession) return
  useArubaStore.getState().reset()
})

/* Restarting ends the session; the room and its cloud stay. */
keep('aruba', useArubaStore, ({ theme, wallpaper, autoEnd, cloud }) => ({ theme, wallpaper, autoEnd, cloud }))
