export type ShellAppId =
  | 'edge' | 'explorer' | 'settings' | 'notes' | 'note' | 'get-started'
  | 'run' | 'run-error' | 'winver'

/* Small windows of the system: they keep their size and only close. */
const dialogs: readonly ShellAppId[] = ['run', 'run-error', 'winver']
export const isDialog = (app: ShellAppId) => dialogs.includes(app)

export type LeaveAction = 'shutdown' | 'restart' | 'sleep'
export type SnapTarget = 'maximized' | 'left' | 'right'

export interface ShellWindow {
  readonly id: string
  readonly app: ShellAppId
  /* Folder, settings page, address or note that the window shows first. */
  readonly param: string | null
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly snap: SnapTarget | null
  readonly minimized: boolean
  readonly z: number
}

export const quickToggleIds = [
  'bluetooth', 'airplane', 'focus', 'cast', 'hotspot',
  'nearby', 'nightLight', 'project',
] as const

export type QuickToggleId = typeof quickToggleIds[number]

export const noteColors = [
  'yellow', 'green', 'pink', 'purple', 'blue', 'gray', 'charcoal',
] as const

export type NoteColor = typeof noteColors[number]

export interface StickyNote {
  readonly id: string
  readonly html: string
  readonly text: string
  readonly color: NoteColor
  readonly updatedAt: number
}

export type VirtualFileKind = 'folder' | 'text' | 'image' | 'welcome'

export interface VirtualFile {
  readonly id: string
  readonly parent: string
  readonly kind: VirtualFileKind
  /* Names of the system are translated; the visitor's own are not. */
  readonly nameKey?: string
  readonly name?: string
  readonly icon?: string
  readonly modifiedAt: number
}
