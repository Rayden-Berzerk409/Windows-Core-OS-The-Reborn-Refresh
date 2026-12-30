import { create } from 'zustand'

import { keep } from '../../../core/state/keep'
import { useSystemStore } from '../../../core/state/system.store'
import { playSound, setPadSounds } from '../../gamepad/sounds'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { achievements, isApp, isGame, type AchievementId, type BackgroundId, type GameId } from './scarlett.catalog'

export type ViewId = 'home' | 'library' | 'store' | 'gamepass' | 'settings' | 'achievements' | 'edge' | 'search' | 'game' | 'play'
export interface View { readonly id: ViewId; readonly param: string }
export type GuideTab = 'home' | 'people' | 'achievements' | 'power'

interface SessionData {
  active: boolean
  view: View
  history: readonly View[]
  guide: GuideTab | null
  /* Options of the game or app that has the focus. */
  menu: string | null
  /* Paused, but still in memory: Quick Resume. */
  running: GameId | null
  recent: readonly string[]
  visited: readonly ViewId[]
}

interface ConsoleData {
  background: BackgroundId
  accent: string
  sounds: boolean
  chime: boolean
  sleep: boolean
  autoOff: number
  video: Readonly<Record<string, boolean>>
  unlocked: readonly AchievementId[]
  toasts: readonly AchievementId[]
  best: Readonly<Partial<Record<GameId, number>>>
  /* Games without an end go on where they were left. */
  saves: Readonly<Partial<Record<GameId, string>>>
}

interface Actions {
  enter: () => void
  go: (id: ViewId, param?: string) => void
  back: () => void
  /* Opens a game or an app by its name. */
  launch: (id: string) => void
  play: (id: GameId) => void
  quit: () => void
  update: (patch: Partial<Pick<SessionData, 'guide' | 'menu'> & Omit<ConsoleData, 'unlocked' | 'toasts' | 'best' | 'saves'>>) => void
  unlock: (id: AchievementId) => void
  dismiss: () => void
  record: (game: GameId, score: number, save?: string) => void
  endSession: () => void
  reset: () => void
}

const home: View = { id: 'home', param: '' }

const emptySession = (): SessionData => ({
  active: false, view: home, history: [], guide: null, menu: null, running: null, visited: [],
  recent: ['circuit', 'gamepass', 'orbit', 'store', 'edge', 'achievements', 'settings', 'blocks', 'tide'],
})

const newConsole = (): ConsoleData => ({
  background: 'impulse', accent: '#107c10', sounds: true, chime: true, sleep: true, autoOff: 0,
  video: { hz50: true, hz24: false, hdr: true, vrr: false, lowLatency: true, ycc: false },
  unlocked: [], toasts: [], best: {}, saves: {},
})

/* The focus returns to where it was when going back. */
const focused = new Map<string, string>()
const keyOf = (view: View) => `${view.id}:${view.param}`
const remember = (view: View) => {
  const key = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.key : undefined
  if (key) focused.set(keyOf(view), key)
}
export const rememberedFocus = (view: View) => focused.get(keyOf(view))

/* State of the virtual console. See what is kept at the end. */
export const useScarlettStore = create<SessionData & ConsoleData & Actions>()((set, get) => ({
  ...emptySession(),
  ...newConsole(),

  enter: () => {
    if (get().active) return
    focused.clear()
    set({ ...emptySession(), active: true })
    window.setTimeout(() => get().unlock('welcome'), 2600)
  },

  go: (id, param = '') => {
    const { view, history, visited } = get()
    if (view.id === id && view.param === param) return set({ guide: null, menu: null })
    remember(view)
    const known = visited.includes(id) ? visited : [...visited, id]
    if (id !== 'home') focused.delete(`${id}:${param}`)
    set({
      view: { id, param }, guide: null, menu: null, visited: known,
      history: id === 'home' ? [] : [...history, view],
    })
    if (known.filter(item => item !== 'home' && item !== 'play' && item !== 'game').length >= 5) get().unlock('explorer')
  },

  back: () => {
    const { view, history } = get()
    if (view.id === 'home') return
    playSound('back')
    set({ view: history.at(-1) ?? home, history: history.slice(0, -1), guide: null, menu: null })
  },

  launch: id => {
    const { go, play, recent } = get()
    if (id !== 'library') set({ recent: [id, ...recent.filter(item => item !== id)].slice(0, 9) })
    if (isGame(id)) {
      play(id)
    } else if (isApp(id)) {
      if (id === 'experiences') go('settings', id)
      else go(id)
    }
  },

  play: id => {
    set({ running: id })
    get().go('play', id)
  },

  quit: () => {
    const { view, back } = get()
    set({ running: null, menu: null })
    if (view.id === 'play') back()
  },

  update: patch => {
    set(patch)
    if (patch.sounds !== undefined) setPadSounds(patch.sounds)
    if (patch.background || patch.accent) get().unlock('style')
  },

  unlock: id => {
    const { active, unlocked, toasts } = get()
    if (!active || unlocked.includes(id)) return
    set({ unlocked: [...unlocked, id], toasts: [...toasts, id] })
    playSound('achievement')
  },

  dismiss: () => set(state => ({ toasts: state.toasts.slice(1) })),

  record: (game, score, save) => set(state => ({
    best: { ...state.best, [game]: Math.max(score, state.best[game] ?? 0) },
    saves: save ? { ...state.saves, [game]: save } : state.saves,
  })),

  endSession: () => { focused.clear(); set(emptySession()) },

  reset: () => { focused.clear(); set({ ...emptySession(), ...newConsole() }) },
}))

export const scoreOf = (unlocked: readonly AchievementId[]) => unlocked.reduce((sum, id) => sum + achievements[id], 0)

useSystemStore.subscribe((state, previous) => {
  // Turning the console off or restarting it ends the session of every shell.
  if (state.phase !== previous.phase && (state.phase === 'shutdown' || state.phase === 'shell-startup')) {
    useScarlettStore.getState().endSession()
    if (state.activeShell === 'scarlett') useDesktopStore.getState().endSession()
  }
  if (state.phase !== previous.phase && state.phase === 'lockscreen') useScarlettStore.setState({ guide: null, menu: null })
  if (state.installedShellSession === previous.installedShellSession) return
  // Changing the shell keeps the installation; anything else is a new one.
  if (previous.mshellSwap && !state.mshellSwap && state.installedShellSession) return
  if (previous.phase === 'recovery' && state.installedShellSession) return
  useScarlettStore.getState().reset()
})

/* The console keeps its settings, its achievements and the saved games. */
keep('scarlett', useScarlettStore, ({ background, accent, sounds, chime, sleep, autoOff, video, unlocked, best, saves }) =>
  ({ background, accent, sounds, chime, sleep, autoOff, video, unlocked, best, saves }), {
  unpack: saved => {
    if (saved.sounds !== undefined) setPadSounds(saved.sounds)
    return saved
  },
})
