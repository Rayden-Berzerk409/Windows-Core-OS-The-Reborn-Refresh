import { create } from 'zustand'

import { keep } from '../../../core/state/keep'
import { useSystemStore } from '../../../core/state/system.store'
import { isDialog } from './desktop.types'
import type {
  LeaveAction, QuickToggleId, ShellAppId, ShellWindow,
  SnapTarget, StickyNote, VirtualFile,
} from './desktop.types'
import type { PopularAppId, PopularSiteId } from './catalog'
import { createVirtualFiles } from './virtual-files'
import { getViewport } from './viewport'

const defaultSizes: Record<ShellAppId, readonly [number, number]> = {
  edge: [1240, 780],
  explorer: [1140, 700],
  settings: [1160, 760],
  notes: [400, 640],
  note: [380, 380],
  'get-started': [1320, 800],
  run: [440, 236],
  'run-error': [440, 186],
  winver: [520, 540],
}

interface DesktopData {
  theme: 'light' | 'dark'
  volume: number
  brightness: number
  toggles: Readonly<Record<QuickToggleId, boolean>>
  windows: readonly ShellWindow[]
  snapPreview: SnapTarget | null
  notes: readonly StickyNote[]
  files: readonly VirtualFile[]
  /* What the visitor chose in Get Started. */
  installs: Readonly<Partial<Record<PopularAppId, 'installing' | 'installed'>>>
  pinnedSites: readonly PopularSiteId[]
  notice: { readonly app: string; readonly id: number } | null
  confirming: LeaveAction | null
  leaving: LeaveAction | null
  asleep: boolean
  /* The first sign-in after a start has the slow reveal and the sound. */
  signedIn: boolean
}

interface DesktopActions {
  update: (patch: Partial<Pick<DesktopData,
    'theme' | 'volume' | 'brightness' | 'snapPreview' | 'notice' |
    'confirming' | 'leaving' | 'asleep' | 'signedIn'>>) => void
  toggle: (id: QuickToggleId) => void
  /* Tells that an app of the concept has no window yet. */
  announce: (app: string) => void
  open: (app: ShellAppId, param?: string) => void
  focus: (id: string) => void
  change: (id: string, patch: Partial<ShellWindow>) => void
  close: (id: string) => void
  createNote: () => void
  editNote: (id: string, patch: Partial<Pick<StickyNote, 'html' | 'text' | 'color'>>) => void
  deleteNote: (id: string) => void
  setFiles: (change: (files: readonly VirtualFile[]) => readonly VirtualFile[]) => void
  install: (ids: readonly PopularAppId[]) => void
  /* Pins the site to the taskbar, or removes it. */
  pinSite: (id: PopularSiteId) => void
  endSession: () => void
  reset: () => void
}

function initialData(): DesktopData {
  return {
    theme: 'light',
    volume: 63,
    brightness: 100,
    toggles: {
      bluetooth: false, airplane: false, focus: false, cast: false,
      hotspot: false, nearby: false, nightLight: false, project: false,
    },
    windows: [],
    snapPreview: null,
    notes: [],
    files: createVirtualFiles(),
    installs: {},
    pinnedSites: [],
    notice: null,
    confirming: null,
    leaving: null,
    asleep: false,
    signedIn: false,
  }
}

/* It goes on after a reload without repeating the numbers it already gave. */
let counter = Date.now()
const nextId = (kind: string) => `${kind}-${++counter}`
const top = (windows: readonly ShellWindow[]) =>
  windows.reduce((highest, item) => Math.max(highest, item.z), 0)

/* Session state of the virtual desktop. See what is kept at the end. */
export const useDesktopStore = create<DesktopData & DesktopActions>()((set, get) => ({
  ...initialData(),

  update: patch => set(patch),

  announce: app => set({ notice: { app, id: ++counter } }),

  toggle: id => set(state => ({
    toggles: { ...state.toggles, [id]: !state.toggles[id] },
  })),

  open: (app, param) => {
    const { windows, focus } = get()
    const existing = windows.find(item =>
      item.app === app && (app !== 'note' || item.param === param))

    // Folders and addresses open their own window; the rest are single.
    const reusable = existing && !(param && (app === 'explorer' || app === 'edge'))
    if (reusable) {
      focus(existing.id)
      if (param) get().change(existing.id, { param })
      return
    }

    const { width, height, unit, bar } = getViewport()
    const [w, h] = defaultSizes[app]
    const dialog = isDialog(app)
    const scale = dialog ? 1 : Math.max(unit, .82)
    const size = {
      width: Math.round(Math.min(w * scale, width - 24)),
      height: Math.round(Math.min(h * scale, height - bar - 24)),
    }
    const step = dialog ? 0 : windows.length % 5 * 28
    // Run opens above the taskbar, in the corner, as in Windows.
    const corner = app === 'run' ? { x: 12, y: Math.round(height - bar - size.height - 12) } : null
    set({
      windows: [...windows, {
        id: nextId(app),
        app,
        param: param ?? null,
        ...size,
        x: Math.round(Math.max(8, Math.min(width - size.width - 8, (width - size.width) / 2 + step))),
        y: Math.round(Math.max(8, Math.min(height - bar - size.height - 8, (height - bar - size.height) / 2.4 + step))),
        ...corner,
        snap: null,
        minimized: false,
        z: top(windows) + 1,
      }],
    })
  },

  focus: id => set(state => {
    const target = state.windows.find(item => item.id === id)
    const highest = top(state.windows)
    if (!target || (target.z === highest && !target.minimized)) return state
    return {
      windows: state.windows.map(item =>
        item.id === id ? { ...item, minimized: false, z: highest + 1 } : item),
    }
  }),

  change: (id, patch) => set(state => ({
    windows: state.windows.map(item => item.id === id ? { ...item, ...patch } : item),
  })),

  close: id => set(state => ({
    windows: state.windows.filter(item => item.id !== id),
  })),

  createNote: () => {
    const id = nextId('note')
    set(state => ({
      notes: [{ id, html: '', text: '', color: 'yellow', updatedAt: Date.now() }, ...state.notes],
    }))
    get().open('note', id)
  },

  editNote: (id, patch) => set(state => ({
    notes: state.notes.map(note =>
      note.id === id ? { ...note, ...patch, updatedAt: Date.now() } : note),
  })),

  deleteNote: id => set(state => ({
    notes: state.notes.filter(note => note.id !== id),
    windows: state.windows.filter(item => item.param !== id),
  })),

  setFiles: change => set(state => ({ files: change(state.files) })),

  install: ids => {
    const added = ids.filter(id => !get().installs[id])
    set(state => ({
      installs: { ...state.installs, ...Object.fromEntries(added.map(id => [id, 'installing'])) },
    }))
    added.forEach((id, position) => window.setTimeout(() => set(state =>
      // A new installation of the system may have cleared the list.
      state.installs[id] ? { installs: { ...state.installs, [id]: 'installed' } } : state,
    ), 2600 + position * 1100))
  },

  pinSite: id => set(state => ({
    pinnedSites: state.pinnedSites.includes(id)
      ? state.pinnedSites.filter(item => item !== id) : [...state.pinnedSites, id],
  })),

  endSession: () => set({
    windows: [], snapPreview: null, notice: null, confirming: null,
    leaving: null, asleep: false, signedIn: false,
  }),

  reset: () => set(initialData()),
}))

/* A new installation starts with a clean desktop. */
useSystemStore.subscribe((state, previous) => {
  // Core Recovery restarts the computer: the files stay, the session does not.
  if (previous.phase === 'recovery' && state.phase !== 'recovery' && state.installedShellSession) {
    useDesktopStore.getState().endSession()
    return
  }
  if (state.installedShellSession === previous.installedShellSession) return
  // An atomic MShell handover replaces only the shell selector, not the installation.
  const swap = previous.mshellSwap
  if (previous.phase === 'shell-transition' && swap && state.mshellSwap === null &&
      state.installedShellSession?.shell === swap.target &&
      previous.installedShellSession?.shell === swap.from && (state.phase === swap.returnPhase || state.phase === 'shell-startup')) return
  useDesktopStore.getState().reset()
})

/* The settings and the files stay in the computer; the open windows do not. */
keep('desktop', useDesktopStore, ({ theme, volume, brightness, toggles, notes, files, installs, pinnedSites }) =>
  ({ theme, volume, brightness, toggles, notes, files, installs, pinnedSites }), {
  unpack: saved => ({ ...saved, installs: Object.fromEntries(Object.keys(saved.installs ?? {}).map(id => [id, 'installed'])) }),
})
