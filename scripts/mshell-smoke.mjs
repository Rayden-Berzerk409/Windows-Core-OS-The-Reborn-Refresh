// Targeted integration smoke test. Uses the real store via Vite SSR, not UI mocks.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const storage = new Map()
const memory = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
}
const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
const oldStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
let server
try {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: memory } })
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memory })
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  const { useSystemStore: store } = await server.ssrLoadModule('/src/core/state/system.store.ts')
  const { useDesktopStore: desktop } = await server.ssrLoadModule('/src/features/shell/core/desktop.store.ts')
  const get = () => store.getState()
  get().resetSystem()
  assert.equal(get().beginMShellJob('aruba'), false)
  const account = { kind: 'local', displayName: 'Test', password: 'test-only' }
  const session = { shell: 'windows-10x', regional: {}, additionalKeyboardLayouts: [], offline: true, services: { oneDriveBackup: false }, connection: null }
  store.setState({
    activeShell: 'windows-10x', installedShellSession: session,
    shells: { 'windows-10x': 'active', aruba: 'unavailable', oasis: 'unavailable', scarlett: 'unavailable', kiosk: 'unavailable' },
    phase: 'desktop', userAccount: account,
  })
  desktop.setState({ signedIn: true, volume: 42, windows: [{ id: 'smoke-window' }] })
  const windowIdentity = desktop.getState().windows
  assert.equal(get().requestMShellSwap('aruba'), false)
  assert.equal(get().beginMShellJob('aruba'), true)
  assert.equal(get().beginMShellJob('oasis'), false)
  while (get().mshellJob.stage !== 'downloading') get().tickMShellJob(get().mshellJob, true)
  const paused = get().mshellJob
  get().tickMShellJob(paused, false)
  assert.equal(get().mshellJob, paused)
  get().cancelMShellJob()
  assert.equal(get().shells.aruba, 'unavailable')
  get().tickMShellJob(paused, true)
  assert.equal(get().mshellJob, null)
  assert.equal(get().beginMShellJob('aruba'), true)
  const stages = new Set()
  for (let i = 0; get().mshellJob && i < 1000; i++) {
    const job = get().mshellJob
    stages.add(job.stage)
    get().tickMShellJob(job, true)
  }
  assert.deepEqual([...stages], ['staged', 'downloading', 'verifying', 'merging', 'provisioning', 'activating'])
  assert.equal(get().shells.aruba, 'ready')
  assert.deepEqual(get().mshellNotices, ['aruba'])
  assert.equal(get().activeShell, 'windows-10x')
  assert.equal(get().requestMShellSwap('aruba'), true)
  const swap = get().mshellSwap
  assert.equal(get().phase, 'shell-transition')
  assert.equal(get().activeShell, 'windows-10x')
  assert.equal(get().requestMShellSwap('aruba'), false)
  assert.equal(get().completeMShellSwap({ ...swap }), false)
  assert.equal(get().completeMShellSwap(swap), true)
  assert.equal(get().phase, 'desktop')
  assert.equal(get().activeShell, 'aruba')
  assert.equal(get().installedShellSession.shell, 'aruba')
  assert.equal(get().userAccount, account)
  assert.equal(get().shells['windows-10x'], 'ready')
  assert.equal(desktop.getState().windows, windowIdentity)
  assert.equal(desktop.getState().volume, 42)
  assert.equal(get().completeMShellSwap(swap), false)
  assert.equal(get().lockShell(), true)
  assert.equal(get().requestMShellSwap('windows-10x'), true)
  assert.equal(get().completeMShellSwap(get().mshellSwap), true)
  assert.equal(get().phase, 'lockscreen')
  assert.equal(desktop.getState().windows, windowIdentity)
  assert.equal(get().finishShellWelcome(), false)
  assert.equal(get().showShellSignIn(), true)
  assert.equal(get().authenticateShell('wrong'), false)
  assert.equal(get().authenticateShell('test-only'), true)
  assert.equal(get().finishShellWelcome(), true)
  assert.equal(get().phase, 'desktop')
  get().showMShell('aruba', false)
  assert.deepEqual(get().mshellHidden, ['aruba'])
  assert.equal(get().shells.aruba, 'ready')
  assert.equal(get().removeMShell('windows-10x'), false)
  assert.equal(get().removeMShell('aruba'), true)
  assert.equal(get().shells.aruba, 'unavailable')
  assert.deepEqual(get().mshellHidden, [])
  assert.equal(get().requestMShellSwap('aruba'), false)
  get().resetSystem()
  assert.equal(get().mshellJob, null)
  assert.equal(get().mshellSwap, null)
  assert.deepEqual(get().mshellNotices, [])
  assert.deepEqual(get().mshellBackups, [])
  console.log('MSHELL STORE SMOKE: PASS')
} finally {
  await server?.close()
  for (const [key, descriptor] of [['window', oldWindow], ['localStorage', oldStorage]]) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor)
    else delete globalThis[key]
  }
}
