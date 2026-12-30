import { create } from 'zustand'

import { useRecoveryStore } from './recovery.store'

export const profiles = ['cmd', 'diskpart'] as const
export type Profile = typeof profiles[number]
export interface TerminalTab { readonly id: number; readonly profile: Profile; readonly running: string | null }

/* The colour schemes that Windows Terminal brings. */
export const schemes = {
  Campbell: ['#0c0c0c', '#cccccc', '#ffffff'], 'Campbell Powershell': ['#012456', '#cccccc', '#ffffff'], 'One Half Dark': ['#282c34', '#dcdfe4', '#ffffff'],
  'Solarized Dark': ['#002b36', '#839496', '#ffffff'], Vintage: ['#000000', '#c0c0c0', '#ffffff'], 'One Half Light': ['#fafafa', '#383a42', '#4f525d'],
} as const
export type Scheme = keyof typeof schemes
export const schemeNames = Object.keys(schemes) as Scheme[]
export const fontSizes = { min: 10, max: 24, usual: 14 } as const

interface TerminalStore {
  tabs: readonly TerminalTab[]
  active: number
  scheme: Scheme
  size: number
  add: (profile: Profile) => void
  close: (id: number) => void
  run: (id: number, running: string | null) => void
  zoom: (step: number) => void
  reset: () => void
}

let ids = 0
const fresh = (profile: Profile = 'cmd'): TerminalTab => ({ id: ++ids, profile, running: null })
const start = () => { const tab = fresh(); return { tabs: [tab], active: tab.id } }

export const useTerminalStore = create<TerminalStore>()((set, get) => ({
  ...start(), scheme: 'Campbell', size: fontSizes.usual,
  add: profile => { const tab = fresh(profile); set(state => ({ tabs: [...state.tabs, tab], active: tab.id })) },
  // The window goes with its last tab.
  close: id => {
    const { tabs, active } = get()
    const left = tabs.filter(tab => tab.id !== id)
    if (!left.length) { useRecoveryStore.getState().close('console'); return }
    const at = tabs.findIndex(tab => tab.id === id)
    set({ tabs: left, active: active === id ? left[Math.min(at, left.length - 1)].id : active })
  },
  run: (id, running) => set(state => ({ tabs: state.tabs.map(tab => tab.id === id ? { ...tab, running } : tab) })),
  zoom: step => set(state => ({ size: step ? Math.max(fontSizes.min, Math.min(fontSizes.max, state.size + step)) : fontSizes.usual })),
  reset: () => set(start()),
}))
