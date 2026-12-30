/* ========================================
   WCOS Simulation Storage
   What survives when the page is reloaded
   ======================================== */

/* Another number forgets what older versions of the project saved. */
const PREFIX = 'wcos-refresh-simulation-1:'
const WAIT = 400

interface Readable<S> {
  getState: () => S
  setState: (patch: Partial<S>) => void
  subscribe: (listener: () => void) => () => void
}
interface Part { readonly restore: () => void; readonly write: () => void }

const parts = new Map<string, Part>()
let running = false

export function readKept<T>(name: string): Partial<T> | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(PREFIX + name) ?? 'null')
    return value && typeof value === 'object' ? value as Partial<T> : null
  } catch { return null }
}

export function writeKept(name: string, value: object): void {
  // Private windows, or a full storage: the simulation goes on without it.
  try { localStorage.setItem(PREFIX + name, JSON.stringify(value)) } catch { /* Nothing to do. */ }
}

const same = (one: object, other: object) => {
  const before = one as Record<string, unknown>, after = other as Record<string, unknown>
  return Object.keys(after).every(key => Object.is(before[key], after[key]))
}

/* Declares which data of a store stays in the computer. Nothing is read or
   written until the application starts: the laboratory and the tests use the
   same stores without leaving a trace. */
export function keep<S extends object>(
  name: string,
  store: Readable<S>,
  pick: (state: S) => Partial<S>,
  { pack = value => value, unpack = value => value }: {
    pack?: (value: Partial<S>) => object
    unpack?: (value: Partial<S>) => Partial<S>
  } = {},
): void {
  let last: object | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  function write() {
    clearTimeout(timer)
    timer = undefined
    const next = pick(store.getState())
    if (last && same(last, next)) return
    last = next
    writeKept(name, pack(next))
  }

  store.subscribe(() => { if (running) timer ??= setTimeout(() => { if (running) write() }, WAIT) })
  parts.set(name, {
    write,
    restore: () => {
      const saved = readKept<S>(name)
      if (saved) store.setState(unpack(saved))
    },
  })
}

export function startKeeping(): void {
  parts.forEach(part => part.restore())
  running = true
  parts.forEach(part => part.write())
  const flush = () => { if (running) parts.forEach(part => part.write()) }
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush() })
}

/* Forgets the whole computer and stops saving it. */
export function forgetKept(): void {
  running = false
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('wcos-')) localStorage.removeItem(key)
  } catch { /* There was nothing saved. */ }
}

/* The fictional passwords are not left in plain sight in the browser. This is
   not encryption: the simulation itself reminds them to whoever forgets one. */
export const seal = (text: string): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text))).split('').reverse().join('')
export function unseal(text: string): string {
  try { return new TextDecoder().decode(Uint8Array.from(atob([...text].reverse().join('')), char => char.charCodeAt(0))) } catch { return '' }
}
