
import assert from 'node:assert/strict'
import { createServer } from 'vite'

/* ========================================
   WCOS Provisioning Policy Activation
   Functional Certification V1.0
   ======================================== */

const storage = new Map()

const memoryStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => {
    storage.set(key, String(value))
  },
  removeItem: (key) => {
    storage.delete(key)
  },
  clear: () => storage.clear(),
}

const originalWindow =
  Object.getOwnPropertyDescriptor(globalThis, 'window')

const originalStorage =
  Object.getOwnPropertyDescriptor(globalThis, 'localStorage')

let server
let passed = 0
let failed = 0

function restoreGlobal(key, descriptor) {
  if (descriptor) {
    Object.defineProperty(globalThis, key, descriptor)
  } else {
    delete globalThis[key]
  }
}

function test(id, name, execute) {
  try {
    execute()
    passed++
    console.log(`${id} - ${name}: PASS`)
  } catch (error) {
    failed++
    console.error(`${id} - ${name}: FAIL`)
    console.error(error)
  }
}

try {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: memoryStorage,
  })

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: {
      localStorage: memoryStorage,
    },
  })

  server = await createServer({
    server: {
      middlewareMode: true,
      hmr: false,
    },
    appType: 'custom',
  })

  const { useSystemStore: store } =
    await server.ssrLoadModule(
      '/src/core/state/system.store.ts',
    )

  const get = () => store.getState()

  const activateOnline = () =>
    get().activateOOBEOnlineProvisioning()

  const activateExpress = () =>
    get().activateOOBEExpressOfflineProvisioning()

  const activateBypass = () =>
    get().activateOOBEBypassNRO()

  const defaultPolicy = {
    mode: 'undetermined',
    bypassNROEnabled: false,
    offlineActivationSource: null,
  }

  const onlinePolicy = {
    mode: 'online',
    bypassNROEnabled: false,
    offlineActivationSource: null,
  }

  const expressPolicy = {
    mode: 'offline',
    bypassNROEnabled: false,
    offlineActivationSource: 'express',
  }

  const bypassPolicy = {
    mode: 'offline',
    bypassNROEnabled: true,
    offlineActivationSource: 'bypass-nro',
  }

  function prepareOOBE(mode = 'express') {
    get().resetSystem()

    const state = get()
    const shell = state.setupEdition.selectedShell

    assert.ok(shell)

    store.setState({
      phase: 'oobe',
      bootSession: null,
      restartMode: null,

      setupEdition: {
        ...state.setupEdition,
        installationTarget: shell,
      },

      shells: {
        ...state.shells,
        [shell]: 'ready',
      },

      preferences: {
        ...state.preferences,
        experienceMode: mode,
      },
    })

    return shell
  }

  function assertPolicy(expected) {
    assert.deepEqual(
      get().oobeProvisioningPolicy,
      expected,
    )
  }

  function assertNoRestart() {
    assert.equal(get().phase, 'oobe')
    assert.equal(get().restartMode, null)
    assert.equal(get().bootSession, null)
  }

  function assertRejectedWithoutMutation() {
    const before = get()

    assert.equal(activateOnline(), false)
    assert.equal(activateExpress(), false)
    assert.equal(activateBypass(), false)

    assert.strictEqual(get(), before)
  }

  function assertBypassRestart(mode) {
    const state = get()

    assertPolicy(bypassPolicy)
    assert.equal(state.phase, 'restart')
    assert.equal(state.restartMode, mode)

    assert.ok(state.bootSession)

    assert.equal(
      state.bootSession.context,
      'oobe-restart',
    )

    assert.equal(state.bootSession.mode, mode)

    assert.equal(
      state.bootSession.oem,
      state.preferences.oemProfile,
    )

    assert.equal(
      state.bootSession.dellLogoVariant,
      state.preferences.dellLogoVariant,
    )
  }

  function completeRestart() {
    const session = get().bootSession

    assert.ok(session)
    assert.equal(get().beginInstalledBoot(), true)
    assert.equal(get().phase, 'boot')

    assert.equal(
      get().completeOOBERestartBoot(session),
      true,
    )

    assertNoRestart()
  }

  function captureInstallationState() {
    const state = get()

    return structuredClone({
      preferences: state.preferences,
      shells: state.shells,
      installedLicenses: state.installedLicenses,
      shellActivation: state.shellActivation,
      setupEdition: state.setupEdition,
      setupStorage: state.setupStorage,
      setupInstallation: state.setupInstallation,
      setupActivation: state.setupActivation,
      setupError: state.setupError,
      activeShell: state.activeShell,
    })
  }

  console.log('\n========================================')
  console.log('WCOS PROVISIONING POLICY ACTIVATION V1.0')
  console.log('FUNCTIONAL CERTIFICATION')
  console.log('========================================\n')

  test('PAE-VFV-01', 'Initial State Authorization', () => {
    get().resetSystem()

    assertPolicy(defaultPolicy)
    assertRejectedWithoutMutation()
  })

  test('PAE-VFV-02', 'Missing Installation Target Rejection', () => {
    prepareOOBE()

    store.setState({
      setupEdition: {
        ...get().setupEdition,
        installationTarget: null,
      },
    })

    assertRejectedWithoutMutation()
  })

  test('PAE-VFV-03', 'Unprepared Shell Rejection', () => {
    const shell = prepareOOBE()

    store.setState({
      shells: {
        ...get().shells,
        [shell]: 'staged',
      },
    })

    assertRejectedWithoutMutation()
  })

  test('PAE-VFV-04', 'Existing Boot Session Rejection', () => {
    prepareOOBE()

    store.setState({
      bootSession: {
        context: 'oobe-restart',
        mode: 'express',
        oem: get().preferences.oemProfile,
        dellLogoVariant:
          get().preferences.dellLogoVariant,
      },
    })

    assertRejectedWithoutMutation()
  })

  test('PAE-VFV-05', 'Existing Restart Mode Rejection', () => {
    prepareOOBE()

    store.setState({
      restartMode: 'express',
    })

    assertRejectedWithoutMutation()
  })

  test('PAE-VFV-06', 'Online Provisioning Activation', () => {
    prepareOOBE()

    assert.equal(activateOnline(), true)
    assertPolicy(onlinePolicy)
    assertNoRestart()
  })

  test('PAE-VFV-07', 'Online Activation Idempotency', () => {
    prepareOOBE()
    assert.equal(activateOnline(), true)

    const before = get()

    assert.equal(activateOnline(), true)
    assert.strictEqual(get(), before)
  })

  test('PAE-VFV-08', 'Express Offline Activation', () => {
    prepareOOBE()

    assert.equal(activateExpress(), true)
    assertPolicy(expressPolicy)
    assertNoRestart()
  })

  test('PAE-VFV-09', 'Express Activation Idempotency', () => {
    prepareOOBE()
    assert.equal(activateExpress(), true)

    const before = get()

    assert.equal(activateExpress(), true)
    assert.strictEqual(get(), before)
  })

  test('PAE-VFV-10', 'Online to Express Transition', () => {
    prepareOOBE()

    assert.equal(activateOnline(), true)
    assert.equal(activateExpress(), true)

    assertPolicy(expressPolicy)
    assertNoRestart()
  })

  test('PAE-VFV-11', 'Express to Online Transition', () => {
    prepareOOBE()

    assert.equal(activateExpress(), true)
    assert.equal(activateOnline(), true)

    assertPolicy(onlinePolicy)
    assertNoRestart()
  })

  test('PAE-VFV-12', 'Authentic BypassNRO Activation', () => {
    prepareOOBE('authentic')

    assert.equal(activateBypass(), true)
    assertBypassRestart('authentic')
  })

  test('PAE-VFV-13', 'Express Mode BypassNRO Activation', () => {
    prepareOOBE('express')

    assert.equal(activateBypass(), true)
    assertBypassRestart('express')
  })

  test('PAE-VFV-14', 'Atomic State Mutation', () => {
    for (const mode of ['authentic', 'express']) {
      for (const source of [
        'undetermined',
        'online',
        'express',
      ]) {
        prepareOOBE(mode)

        if (source === 'online') {
          assert.equal(activateOnline(), true)
        }

        if (source === 'express') {
          assert.equal(activateExpress(), true)
        }

        const notifications = []

        const unsubscribe = store.subscribe(
          (state, previousState) => {
            notifications.push({
              state,
              previousState,
            })
          },
        )

        try {
          assert.equal(activateBypass(), true)

          assert.equal(notifications.length, 1)

          const { state, previousState } =
            notifications[0]

          assert.equal(previousState.phase, 'oobe')

          assert.equal(
            previousState.oobeProvisioningPolicy
              .bypassNROEnabled,
            false,
          )

          assert.deepEqual(
            state.oobeProvisioningPolicy,
            bypassPolicy,
          )

          assert.equal(state.phase, 'restart')
          assert.equal(state.restartMode, mode)

          assert.ok(state.bootSession)

          assert.equal(
            state.bootSession.context,
            'oobe-restart',
          )

          assert.equal(state.bootSession.mode, mode)
        } finally {
          unsubscribe()
        }
      }
    }
  })

  test('PAE-VFV-15', 'Rejected Activation Immutability', () => {
    prepareOOBE()
    assert.equal(activateOnline(), true)

    store.setState({
      restartMode: 'express',
    })

    let notifications = 0

    const unsubscribe = store.subscribe(() => {
      notifications++
    })

    try {
      assertRejectedWithoutMutation()
      assertPolicy(onlinePolicy)
      assert.equal(notifications, 0)
    } finally {
      unsubscribe()
    }
  })

  test('PAE-VFV-16', 'Duplicate Restart Rejection', () => {
    prepareOOBE()

    assert.equal(activateBypass(), true)

    assertRejectedWithoutMutation()
    assertBypassRestart('express')
  })

  test('PAE-VFV-17', 'Installation State Preservation', () => {
    prepareOOBE()

    const before = captureInstallationState()

    assert.equal(activateBypass(), true)

    assert.deepEqual(
      captureInstallationState(),
      before,
    )

    completeRestart()

    assert.deepEqual(
      captureInstallationState(),
      before,
    )
  })

  test('PAE-VFV-18', 'Policy Preservation During Boot', () => {
    prepareOOBE()

    assert.equal(activateBypass(), true)

    const policy = get().oobeProvisioningPolicy
    const session = get().bootSession

    assert.equal(get().beginInstalledBoot(), true)
    assert.equal(get().phase, 'boot')

    assert.strictEqual(
      get().oobeProvisioningPolicy,
      policy,
    )

    assert.equal(
      get().completeOOBERestartBoot(session),
      true,
    )

    assert.strictEqual(
      get().oobeProvisioningPolicy,
      policy,
    )

    assertPolicy(bypassPolicy)
    assertNoRestart()
  })

  test('PAE-VFV-19', 'BypassNRO Online Protection', () => {
    prepareOOBE()
    assert.equal(activateBypass(), true)
    completeRestart()

    const before = get()

    assert.equal(activateOnline(), false)
    assert.strictEqual(get(), before)
    assertPolicy(bypassPolicy)
  })

  test('PAE-VFV-20', 'BypassNRO Express Protection', () => {
    prepareOOBE()
    assert.equal(activateBypass(), true)
    completeRestart()

    const before = get()

    assert.equal(activateExpress(), false)
    assert.strictEqual(get(), before)
    assertPolicy(bypassPolicy)
  })

  test('PAE-VFV-21', 'Consecutive BypassNRO Restart', () => {
    prepareOOBE()

    let previousSession = null

    for (let iteration = 0; iteration < 10; iteration++) {
      assert.equal(activateBypass(), true)

      assertBypassRestart('express')

      assert.notStrictEqual(
        get().bootSession,
        previousSession,
      )

      previousSession = get().bootSession

      completeRestart()
      assertPolicy(bypassPolicy)
    }
  })

  test('PAE-VFV-22', 'Independent Contextual Restart', () => {
    for (const source of [
      'undetermined',
      'online',
      'express',
      'bypass-nro',
    ]) {
      prepareOOBE()

      if (source === 'online') {
        assert.equal(activateOnline(), true)
      }

      if (source === 'express') {
        assert.equal(activateExpress(), true)
      }

      if (source === 'bypass-nro') {
        assert.equal(activateBypass(), true)
        completeRestart()
      }

      const policy = get().oobeProvisioningPolicy

      assert.equal(get().requestOOBERestart(), true)

      assert.strictEqual(
        get().oobeProvisioningPolicy,
        policy,
      )

      completeRestart()

      assert.strictEqual(
        get().oobeProvisioningPolicy,
        policy,
      )
    }
  })

  test('PAE-VFV-23', 'Full System Reset', () => {
    prepareOOBE()

    assert.equal(activateBypass(), true)

    get().resetSystem()

    assertPolicy(defaultPolicy)

    assert.equal(
      get().phase,
      'experience-configuration',
    )

    assert.equal(get().bootSession, null)
    assert.equal(get().restartMode, null)

    assertRejectedWithoutMutation()
  })

  test('PAE-VFV-24', 'Persistence Isolation', () => {
    prepareOOBE()

    function assertPersistedPreferencesOnly() {
      const raw = memoryStorage.getItem(
        'wcos-refresh-system-state',
      )

      assert.ok(raw)

      const persisted = JSON.parse(raw)

      assert.deepEqual(
        Object.keys(persisted.state).sort(),
        ['preferences'],
      )

      assert.deepEqual(
        persisted.state.preferences,
        get().preferences,
      )
    }

    assert.equal(activateOnline(), true)
    assertPersistedPreferencesOnly()

    assert.equal(activateExpress(), true)
    assertPersistedPreferencesOnly()

    assert.equal(activateBypass(), true)
    assertPersistedPreferencesOnly()

    completeRestart()
    assertPersistedPreferencesOnly()
  })

  console.log('\n========================================')
  console.log(`Passed: ${passed}`)
  console.log(`Failed: ${failed}`)
  console.log(`Total: ${passed}/${passed + failed}`)

  const certified = failed === 0 && passed === 24

  console.log(
    `PROVISIONING ACTIVATION CERTIFICATION: ${
      certified ? 'PASS' : 'FAIL'
    }`,
  )

  console.log('========================================\n')

  if (!certified) {
    process.exitCode = 1
  }
} finally {
  try {
    await server?.close()
  } finally {
    restoreGlobal('window', originalWindow)
    restoreGlobal('localStorage', originalStorage)
  }
}
