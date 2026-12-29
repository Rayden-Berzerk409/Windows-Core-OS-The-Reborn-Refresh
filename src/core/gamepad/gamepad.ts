import { create } from 'zustand'

/* ========================================
   WCOS Game Controllers
   Any controller speaks as one of Xbox
   ======================================== */

export const padButtons = [
  'a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'ls', 'rs',
  'up', 'down', 'left', 'right', 'guide',
] as const

export type PadButton = typeof padButtons[number]
export type PadPhase = 'down' | 'repeat' | 'up'
export type PadListener = (button: PadButton, phase: PadPhase) => boolean | void

/* Where the browser finds a button: its number, or one end of an axis. */
export type PadBinding = number | { readonly axis: number; readonly sign: 1 | -1 }
export type PadMap = Partial<Record<PadButton, PadBinding>>

export interface PadInfo {
  readonly index: number
  readonly id: string
  readonly name: string
  /* The browser recognized the arrangement of an Xbox controller. */
  readonly standard: boolean
  readonly rumble: boolean
}

interface GamepadState {
  pads: readonly PadInfo[]
  /* The last one that was used. */
  active: number | null
  /* Own arrangements, by model. They stay in this browser. */
  maps: Readonly<Record<string, PadMap>>
  learning: PadButton | null
  learn: (button: PadButton | null) => void
  setMap: (id: string, map: PadMap | null) => void
}

const STORAGE = 'wcos-gamepad'

function readMaps(): Record<string, PadMap> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE) ?? '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, PadMap> : {}
  } catch {
    return {}
  }
}

export const useGamepadStore = create<GamepadState>()((set, get) => ({
  pads: [],
  active: null,
  maps: readMaps(),
  learning: null,
  learn: learning => set({ learning }),
  setMap: (id, map) => {
    const maps = Object.fromEntries(Object.entries(get().maps).filter(([key]) => key !== id))
    if (map) maps[id] = map
    set({ maps })
    try { localStorage.setItem(STORAGE, JSON.stringify(maps)) } catch { /* Private windows forget it. */ }
  },
}))

/* ARRANGEMENTS */

/* https://w3c.github.io/gamepad/#remapping: an Xbox controller in order. */
const standardMap: PadMap = {
  a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, view: 8, menu: 9, ls: 10, rs: 11,
  up: 12, down: 13, left: 14, right: 15, guide: 16,
}

/* Wireless controllers the browser does not know, in their usual HID order. */
const wirelessMap: PadMap = {
  a: 0, b: 1, x: 3, y: 4, lb: 6, rb: 7, lt: 8, rt: 9, view: 10, menu: 11, guide: 12, ls: 13, rs: 14,
}

const defaultMap = (pad: Gamepad) =>
  pad.mapping === 'standard' || pad.buttons.length < 13 ? standardMap : wirelessMap

/* Some models report the directional pad as one axis with eight positions. */
function hat(pad: Gamepad): readonly PadButton[] {
  const value = pad.axes[9]
  if (pad.mapping === 'standard' || value === undefined || value > 1.05 || value === 0) return []
  const position = Math.round((value + 1) * 3.5) % 8
  const found: PadButton[] = []
  if (position === 7 || position <= 1) found.push('up')
  if (position >= 1 && position <= 3) found.push('right')
  if (position >= 3 && position <= 5) found.push('down')
  if (position >= 5) found.push('left')
  return found
}

function isPressed(pad: Gamepad, binding: PadBinding | undefined): boolean {
  if (binding === undefined) return false
  if (typeof binding === 'number') {
    const button = pad.buttons[binding]
    return !!button && (button.pressed || button.value > .45)
  }
  return (pad.axes[binding.axis] ?? 0) * binding.sign > .6
}

function nameOf(id: string): string {
  const name = id.replace(/\(.*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim()
  return /^(xinput|unknown gamepad|)$/i.test(name) ? '' : name
}

/* READING */

const pressed = new Map<PadButton, number>()
const raw = new Map<number, { buttons: boolean[]; axes: number[] }>()
const listeners: PadListener[] = []
const watchers = new Set<PadListener>()
const sticks = { x: 0, y: 0, rx: 0, ry: 0, lt: 0, rt: 0 }
const keys = new Set<PadButton>()
let users = 0
let request = 0

const FIRST_REPEAT = 420
const NEXT_REPEAT = 110
const directions: ReadonlySet<PadButton> = new Set(['up', 'down', 'left', 'right'])

let fallback: ((button: PadButton) => void) | null = null

/* The most recent listener answers first. What nobody claims moves the focus,
   unless the browser is going to do it by itself. */
export function emitPad(button: PadButton, phase: PadPhase, claimedOnly = false): boolean {
  if (phase === 'down') {
    document.documentElement.dataset.input = 'pad'
    // A screen that sleeps wakes up with any button.
    window.dispatchEvent(new Event('wcos-pad'))
  }
  for (const watch of watchers) watch(button, phase)
  for (let index = listeners.length - 1; index >= 0; index--) {
    if (listeners[index]?.(button, phase)) return true
  }
  if (phase !== 'up' && !claimedOnly) fallback?.(button)
  return false
}

export function setPadFallback(next: typeof fallback) { fallback = next }

/* Sees every button, also those that a screen keeps for itself. */
export function watchPad(listener: PadListener): () => void {
  watchers.add(listener)
  return () => { watchers.delete(listener) }
}

export function listenPad(listener: PadListener): () => void {
  listeners.push(listener)
  return () => { listeners.splice(listeners.indexOf(listener), 1) }
}

/* Continuous reading for games: controller and keyboard at once. */
export function readPad() {
  const held = (button: PadButton) => pressed.has(button) || keys.has(button)
  const arrow = (less: PadButton, more: PadButton) => (held(more) ? 1 : 0) - (held(less) ? 1 : 0)
  return {
    x: Math.abs(sticks.x) > .18 ? sticks.x : arrow('left', 'right'),
    y: Math.abs(sticks.y) > .18 ? sticks.y : arrow('up', 'down'),
    rx: Math.abs(sticks.rx) > .18 ? sticks.rx : 0,
    ry: Math.abs(sticks.ry) > .18 ? sticks.ry : 0,
    lt: Math.max(sticks.lt, held('lt') ? 1 : 0),
    rt: Math.max(sticks.rt, held('rt') ? 1 : 0),
    held,
  }
}

export const holdKey = (button: PadButton, down: boolean) => { if (down) keys.add(button); else keys.delete(button) }

function refreshPads(list: readonly Gamepad[]) {
  const { pads } = useGamepadStore.getState()
  if (pads.length === list.length && pads.every((pad, index) => pad.id === list[index].id && pad.index === list[index].index)) return
  const kept = useGamepadStore.getState().active
  useGamepadStore.setState({
    pads: list.map(pad => ({
      index: pad.index, id: pad.id, name: nameOf(pad.id), standard: pad.mapping === 'standard',
      rumble: !!pad.vibrationActuator,
    })),
    active: list.some(pad => pad.index === kept) ? kept : list[0]?.index ?? null,
  })
}

/* While a button is being taught, the first thing that moves is the answer. */
function learnFrom(pad: Gamepad, before: { buttons: boolean[]; axes: number[] }): PadBinding | null {
  const button = pad.buttons.findIndex((item, index) => item.pressed && !before.buttons[index])
  if (button >= 0) return button
  const axis = pad.axes.findIndex((value, index) => Math.abs(value) > .7 && Math.abs(value - (before.axes[index] ?? 0)) > .5)
  return axis >= 0 ? { axis, sign: pad.axes[axis] > 0 ? 1 : -1 } : null
}

type Teacher = (button: PadButton, binding: PadBinding) => void
let teacher: Teacher | null = null
export function teachPad(next: Teacher | null) { teacher = next }

function read() {
  request = requestAnimationFrame(read)
  const list = navigator.getGamepads().filter((pad): pad is Gamepad => !!pad?.connected)
  refreshPads(list)

  const { maps, learning } = useGamepadStore.getState()
  const now = performance.now()
  const down = new Set<PadButton>()
  Object.assign(sticks, { x: 0, y: 0, rx: 0, ry: 0, lt: 0, rt: 0 })

  for (const pad of list) {
    const before = raw.get(pad.index)
    const current = { buttons: pad.buttons.map(button => button.pressed), axes: [...pad.axes] }
    raw.set(pad.index, current)
    if (current.buttons.some((value, index) => value && !before?.buttons[index]) && useGamepadStore.getState().active !== pad.index) {
      useGamepadStore.setState({ active: pad.index })
    }
    if (learning) {
      const binding = before && learnFrom(pad, before)
      if (binding !== null && binding !== undefined) teacher?.(learning, binding)
      continue
    }

    const map = { ...defaultMap(pad), ...maps[pad.id] }
    for (const button of padButtons) if (isPressed(pad, map[button])) down.add(button)
    if (!maps[pad.id]?.up) for (const button of hat(pad)) down.add(button)

    const [x = 0, y = 0] = pad.axes
    if (Math.hypot(x, y) > Math.hypot(sticks.x, sticks.y)) Object.assign(sticks, { x, y })
    if (pad.mapping === 'standard') {
      Object.assign(sticks, {
        rx: pad.axes[2] ?? 0, ry: pad.axes[3] ?? 0,
        lt: pad.buttons[6]?.value ?? 0, rt: pad.buttons[7]?.value ?? 0,
      })
    }
    // The left stick also moves the focus.
    if (Math.abs(x) > .55 && Math.abs(x) > Math.abs(y)) down.add(x > 0 ? 'right' : 'left')
    else if (Math.abs(y) > .55) down.add(y > 0 ? 'down' : 'up')
  }

  for (const button of [...pressed.keys()]) {
    if (down.has(button)) continue
    pressed.delete(button)
    emitPad(button, 'up')
  }
  for (const button of down) {
    const next = pressed.get(button)
    if (next === undefined) {
      pressed.set(button, now + FIRST_REPEAT)
      emitPad(button, 'down')
    } else if (directions.has(button) && now >= next) {
      pressed.set(button, now + NEXT_REPEAT)
      emitPad(button, 'repeat')
    }
  }
}

/* Reads only while a shell for controllers is on screen. */
export function startPads(): () => void {
  if (users++ === 0) request = requestAnimationFrame(read)
  return () => {
    if (--users > 0) return
    cancelAnimationFrame(request)
    pressed.clear()
    keys.clear()
    raw.clear()
    useGamepadStore.setState({ learning: null })
  }
}

export function rumble(strong = .5, duration = 180) {
  const { active } = useGamepadStore.getState()
  const pad = active === null ? null : navigator.getGamepads()[active]
  void pad?.vibrationActuator?.playEffect('dual-rumble', {
    duration, strongMagnitude: strong, weakMagnitude: Math.min(1, strong * 1.4),
  }).catch(() => undefined)
}
