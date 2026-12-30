import { create } from 'zustand'

import { recoveryVersion } from '../../../core/recovery'
import { useSystemStore } from '../../../core/state/system.store'

export const toolIds = [
  'startup', 'shells', 'restore', 'reinstall',
  'edge', 'disks', 'devices', 'console', 'updates', 'files', 'logs',
] as const
export type ToolId = typeof toolIds[number]

/* They read or change the installed system, so its owner has to sign in. */
const guarded: readonly ToolId[] = ['shells', 'restore', 'reinstall', 'disks', 'console', 'updates', 'files']

export type FileKind = 'iso' | 'msu' | 'cab' | 'driver' | 'folder'
export type DriveId = 'E' | 'X'
export interface RecoveryFile {
  readonly id: string
  readonly name: string
  readonly kind: FileKind
  readonly megabytes: number
  readonly drive: DriveId
}
export interface Download extends RecoveryFile {
  readonly received: number
  readonly paused: boolean
}

/* The USB drive of the visitor and the memory where WinPE itself runs. */
export const driveSizes: Record<DriveId, number> = { E: 29_800, X: 512 }

export interface ToolWindow {
  readonly tool: ToolId
  readonly z: number
  readonly minimized: boolean
  readonly maximized: boolean
  readonly x: number
  readonly y: number
}

export interface LogLine { readonly id: number; readonly at: number; readonly key: string; readonly values?: Record<string, string> }

interface RecoveryStore {
  /* Until the computer restarts. */
  booted: boolean
  unlocked: boolean
  windows: readonly ToolWindow[]
  /* What waits for the owner to sign in. */
  waiting: ToolId | null
  mounted: string | null
  downloads: readonly Download[]
  log: readonly LogLine[]
  address: string
  /* What survives: the USB drive and the recovery partition. */
  files: readonly RecoveryFile[]
  installed: readonly string[]
  /* Devices that the visitor has turned off. */
  disabled: readonly string[]
  version: string
  /* A tool that opens by itself when Core Recovery starts. */
  first: ToolId | null
  begin: () => void
  ready: () => void
  open: (tool: ToolId, address?: string) => void
  unlock: () => void
  cancelUnlock: () => void
  focus: (tool: ToolId) => void
  change: (tool: ToolId, patch: Partial<ToolWindow>) => void
  close: (tool: ToolId) => void
  write: (key: string, values?: Record<string, string>) => void
  download: (file: Omit<RecoveryFile, 'id' | 'drive'>, drive: DriveId) => boolean
  setDownload: (id: string, paused: boolean) => void
  cancelDownload: (id: string) => void
  tick: (megabytes: number) => void
  addFile: (file: RecoveryFile) => void
  removeFile: (id: string) => void
  install: (file: RecoveryFile) => void
}

let ids = 0

export const usedOn = (drive: DriveId, files: readonly RecoveryFile[], downloads: readonly Download[] = []) =>
  [...files, ...downloads].filter(file => file.drive === drive).reduce((sum, file) => sum + file.megabytes, 0)

const needsOwner = (tool: ToolId) => guarded.includes(tool) && !useRecoveryStore.getState().unlocked &&
  useSystemStore.getState().installedShellSession !== null

export const useRecoveryStore = create<RecoveryStore>()((set, get) => ({
  booted: false, unlocked: false, windows: [], waiting: null, mounted: null, downloads: [], log: [],
  address: 'edge://recovery',
  files: [], installed: [], disabled: [], version: recoveryVersion.shipped, first: null,

  // WinPE runs in memory: every start is a new one.
  begin: () => set(state => ({
    booted: false, unlocked: false, windows: [], waiting: null, mounted: null, downloads: [], log: [], disabled: [],
    address: 'edge://recovery', files: state.files.filter(file => file.drive === 'E'),
  })),

  ready: () => {
    const { first, booted } = get()
    if (booted) return
    set({ booted: true, first: null })
    get().write('ready', { version: get().version })
    if (first) get().open(first)
  },

  open: (tool, address) => {
    if (address) set({ address })
    if (needsOwner(tool)) { set({ waiting: tool }); return }
    const { windows } = get()
    if (windows.some(item => item.tool === tool)) { get().focus(tool); return }
    const step = windows.length % 4
    set({ windows: [...windows, { tool, z: Math.max(0, ...windows.map(item => item.z)) + 1,
      minimized: false, maximized: false, x: step * 28, y: step * 20 - 30 }] })
    get().write('opened', { tool })
  },

  unlock: () => {
    const { waiting } = get()
    set({ unlocked: true, waiting: null })
    get().write('unlocked')
    if (waiting) get().open(waiting)
  },
  cancelUnlock: () => set({ waiting: null }),

  focus: tool => set(state => ({
    windows: state.windows.map(item => item.tool === tool
      ? { ...item, minimized: false, z: Math.max(0, ...state.windows.map(other => other.z)) + 1 } : item),
  })),
  change: (tool, patch) => set(state => ({ windows: state.windows.map(item => item.tool === tool ? { ...item, ...patch } : item) })),
  close: tool => set(state => ({ windows: state.windows.filter(item => item.tool !== tool) })),

  write: (key, values) => set(state => ({ log: [...state.log, { id: ++ids, at: Date.now(), key, values }] })),

  download: (file, drive) => {
    const { files, downloads } = get()
    if ([...files, ...downloads].some(item => item.name === file.name && item.drive === drive)) return false
    if (usedOn(drive, files, downloads) + file.megabytes > driveSizes[drive]) return false
    set({ downloads: [...downloads, { ...file, id: `file-${++ids}`, drive, received: 0, paused: false }] })
    return true
  },
  setDownload: (id, paused) => set(state => ({ downloads: state.downloads.map(item => item.id === id ? { ...item, paused } : item) })),
  cancelDownload: id => set(state => ({ downloads: state.downloads.filter(item => item.id !== id) })),

  tick: megabytes => {
    const { downloads } = get()
    const running = downloads.filter(item => !item.paused)
    if (!running.length) return
    const share = megabytes / running.length
    const next = downloads.map(item => item.paused ? item : { ...item, received: Math.min(item.megabytes, item.received + share) })
    const done = next.filter(item => item.received >= item.megabytes)
    set(state => ({
      downloads: next.filter(item => !done.includes(item)),
      files: [...state.files, ...done.map(({ id, name, kind, megabytes: size, drive }) => ({ id, name, kind, megabytes: size, drive }))],
    }))
    done.forEach(item => get().write('downloaded', { name: item.name, drive: `${item.drive}:` }))
  },

  addFile: file => set(state => ({ files: [...state.files.filter(item => item.id !== file.id), file] })),
  removeFile: id => set(state => ({ files: state.files.filter(item => item.id !== id) })),
  install: file => {
    set(state => ({ installed: [...state.installed, file.name],
      version: file.name.includes('recovery') ? recoveryVersion.updated : state.version }))
    get().write('installed', { name: file.name })
  },
}))

/* The updates and the drivers leave with the installation; the drive stays. */
useSystemStore.subscribe((state, previous) => {
  if (previous.installedShellSession && !state.installedShellSession) useRecoveryStore.setState({ installed: [] })
  if (state.phase === 'recovery' && previous.phase !== 'recovery') useRecoveryStore.getState().begin()
})
