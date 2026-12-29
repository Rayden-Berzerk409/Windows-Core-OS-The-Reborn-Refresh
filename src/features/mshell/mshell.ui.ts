import { create } from 'zustand'

import { useSystemStore } from '../../core/state/system.store'
import type { ShellId } from '../../core/types/system.types'

/* overview: windows and shells · store: new shell · switch: confirmation */
export type MShellView = 'overview' | 'store' | 'switch'

interface MShellUI {
  view: MShellView | null
  target: ShellId | null
  /* Where cancelling the switch returns to. */
  origin: MShellView | null
  open: (view: 'overview' | 'store') => void
  ask: (target: ShellId) => void
  back: () => void
  close: () => void
}

const closed = { view: null, target: null, origin: null } as const

/* Which surface of Morphable Shell is open. Every entry point uses it. */
export const useMShellUI = create<MShellUI>()((set, get) => ({
  ...closed,
  open: view => set({ view, target: null, origin: get().view === 'overview' ? 'overview' : null }),
  ask: target => set({ view: 'switch', target, origin: get().view }),
  back: () => {
    const { view, origin } = get()
    if (view === 'switch' && origin === 'store') set({ view: 'store', target: null, origin: null })
    else if (view !== 'overview' && origin === 'overview') set({ ...closed, view: 'overview' })
    else set(closed)
  },
  close: () => set(closed),
}))

/* Locking, switching or turning off leaves every surface closed. */
useSystemStore.subscribe((state, previous) => {
  if (state.phase !== previous.phase) useMShellUI.getState().close()
})
