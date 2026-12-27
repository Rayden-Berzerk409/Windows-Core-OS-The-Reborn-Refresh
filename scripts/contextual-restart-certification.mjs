
import assert from 'node:assert/strict'
import { createServer } from 'vite'

/* ========================================
   WCOS Contextual System Restart Engine
   Foundation Functional Certification
   V1.0
   ======================================== */

const storageData = new Map()

const memoryStorage = {
  get length() {
    return storageData.size
  },

  key(index) {
    return [...storageData.keys()][index] ?? null
  },

  getItem(key) {
    return storageData.get(String(key)) ?? null
  },

  setItem(key, value) {
    storageData.set(String(key), String(value))
  },

  removeItem(key) {
    storageData.delete(String(key))
  },

  clear() {
    storageData.clear()
  },
}

const originalStorage =
  Object.getOwnPropertyDescriptor(
    globalThis,
    'localStorage',
  )

const originalWindow =
  Object.getOwnPropertyDescriptor(
    globalThis,
    'window',
  )

const results = []

let server

try {
  Object.defineProperty(
    globalThis,
    'localStorage',
    {
      configurable: true,
      writable: true,
      value: memoryStorage,
    },
  )

  Object.defineProperty(
    globalThis,
    'window',
    {
      configurable: true,
      writable: true,
      value: {
        localStorage: memoryStorage,
      },
    },
  )

  console.log(
    '[CERTIFICATION ENV] In-memory storage: READY',
  )

  console.log(
    '[CERTIFICATION ENV] Browser window adapter: READY',
  )

  server = await createServer({
    server: {
      middlewareMode: true,
      hmr: false,
    },
    appType: 'custom',
  })

  const { useSystemStore } =
    await server.ssrLoadModule(
      '/src/core/state/system.store.ts',
    )

  const {
    resolveOfflineProvisioningPolicy,
  } = await server.ssrLoadModule(
    '/src/core/provisioning/index.ts',
  )

  const get = () => useSystemStore.getState()
  const set = (state) => useSystemStore.setState(state)

  const initialPreferences =
    structuredClone(get().preferences)

  const preservedKeys = [
    'preferences',
    'oobeProvisioningPolicy',
    'shells',
    'installedLicenses',
    'shellActivation',
    'setupEdition',
    'setupStorage',
    'setupInstallation',
    'setupActivation',
    'setupError',
    'activeShell',
  ]

  function prepareOOBE(mode = 'authentic') {
    get().resetSystem()

    const shell = Object.keys(get().shells)[0]

    assert.ok(shell, 'Shell catalog unavailable')

    set({
      phase: 'oobe',
      bootSession: null,
      restartMode: null,

      preferences: {
        ...initialPreferences,
        experienceMode: mode,
      },

      setupEdition: {
        ...get().setupEdition,
        selectedShell: shell,
        installationTarget: shell,
      },

      shells: {
        ...get().shells,
        [shell]: 'ready',
      },
    })

    return shell
  }

  function requestRestart() {
    assert.equal(
      get().requestOOBERestart(),
      true,
    )

    const session = get().bootSession

    assert.ok(session)

    return session
  }

  function beginRestartBoot() {
    const session = requestRestart()

    assert.equal(
      get().beginInstalledBoot(),
      true,
    )

    return session
  }

  function snapshotPreservedState() {
    return structuredClone(
      Object.fromEntries(
        preservedKeys.map(
          key => [key, get()[key]],
        ),
      ),
    )
  }

  function assertPreservedState(expected) {
    assert.deepEqual(
      snapshotPreservedState(),
      expected,
    )
  }

  function activateBypassPolicy() {
    set({
      oobeProvisioningPolicy:
        resolveOfflineProvisioningPolicy(
          get().oobeProvisioningPolicy,
          'bypass-nro',
        ),
    })
  }

  function test(name, callback) {
    try {
      get().resetSystem()

      set({
        preferences:
          structuredClone(initialPreferences),
      })

      callback()

      results.push({
        Test: name,
        Result: 'PASS',
      })

      console.log(`${name}: PASS`)
    } catch (error) {
      results.push({
        Test: name,
        Result: 'FAIL',
      })

      console.error(`${name}: FAIL`)
      console.error(error)
    }
  }

  console.log(`
========================================
WCOS CONTEXTUAL RESTART FOUNDATION V1.0
FUNCTIONAL CERTIFICATION
========================================
`)

  test(
    'CRF-VFV-01 — Initial State Rejection',
    () => {
      const before = get()

      assert.equal(
        get().requestOOBERestart(),
        false,
      )

      assert.strictEqual(get(), before)
    },
  )

  test(
    'CRF-VFV-02 — Missing Installation Target Rejection',
    () => {
      prepareOOBE()

      set({
        setupEdition: {
          ...get().setupEdition,
          installationTarget: null,
        },
      })

      const before = get()

      assert.equal(
        get().requestOOBERestart(),
        false,
      )

      assert.strictEqual(get(), before)
    },
  )

  test(
    'CRF-VFV-03 — Unprepared Shell Rejection',
    () => {
      const shell = prepareOOBE()

      for (const status of [
        'unavailable',
        'staged',
        'provisioning',
      ]) {
        set({
          shells: {
            ...get().shells,
            [shell]: status,
          },
        })

        const before = get()

        assert.equal(
          get().requestOOBERestart(),
          false,
        )

        assert.strictEqual(get(), before)
      }
    },
  )

  test(
    'CRF-VFV-04 — Existing Boot Session Rejection',
    () => {
      prepareOOBE()

      const preferences = get().preferences

      set({
        bootSession: {
          context: 'first-experience',
          mode: preferences.experienceMode,
          oem: preferences.oemProfile,
          dellLogoVariant:
            preferences.dellLogoVariant,
        },
      })

      const before = get()

      assert.equal(
        get().requestOOBERestart(),
        false,
      )

      assert.strictEqual(get(), before)
    },
  )

  test(
    'CRF-VFV-05 — Existing Restart Mode Rejection',
    () => {
      prepareOOBE()

      set({
        restartMode: 'authentic',
      })

      const before = get()

      assert.equal(
        get().requestOOBERestart(),
        false,
      )

      assert.strictEqual(get(), before)
    },
  )

  test(
    'CRF-VFV-06 — Authentic Restart Request',
    () => {
      prepareOOBE('authentic')

      const session = requestRestart()

      assert.equal(get().phase, 'restart')
      assert.equal(get().restartMode, 'authentic')
      assert.equal(session.mode, 'authentic')
      assert.equal(session.context, 'oobe-restart')
    },
  )

  test(
    'CRF-VFV-07 — Express Restart Request',
    () => {
      prepareOOBE('express')

      const session = requestRestart()

      assert.equal(get().phase, 'restart')
      assert.equal(get().restartMode, 'express')
      assert.equal(session.mode, 'express')
      assert.equal(session.context, 'oobe-restart')
    },
  )

  test(
    'CRF-VFV-08 — Duplicate Restart Rejection',
    () => {
      prepareOOBE()

      const session = requestRestart()

      assert.equal(
        get().requestOOBERestart(),
        false,
      )

      assert.strictEqual(
        get().bootSession,
        session,
      )

      assert.equal(get().phase, 'restart')
    },
  )

  test(
    'CRF-VFV-09 — Installation State Preservation',
    () => {
      prepareOOBE()

      const before = snapshotPreservedState()

      const session = requestRestart()

      assertPreservedState(before)

      assert.equal(
        get().beginInstalledBoot(),
        true,
      )

      assertPreservedState(before)

      assert.equal(
        get().completeOOBERestartBoot(session),
        true,
      )

      assertPreservedState(before)
    },
  )

  test(
    'CRF-VFV-10 — Provisioning Policy Preservation',
    () => {
      prepareOOBE()

      activateBypassPolicy()

      const policy = get().oobeProvisioningPolicy

      assert.equal(policy.mode, 'offline')
      assert.equal(policy.bypassNROEnabled, true)

      const session = requestRestart()

      assert.strictEqual(
        get().oobeProvisioningPolicy,
        policy,
      )

      assert.equal(
        get().beginInstalledBoot(),
        true,
      )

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
    },
  )

  test(
    'CRF-VFV-11 — Boot Session Configuration',
    () => {
      prepareOOBE('express')

      set({
        preferences: {
          ...get().preferences,
          oemProfile: 'dell',
          dellLogoVariant: 'blue',
        },
      })

      const session = requestRestart()

      assert.deepEqual(session, {
        context: 'oobe-restart',
        mode: 'express',
        oem: 'dell',
        dellLogoVariant: 'blue',
      })
    },
  )

  test(
    'CRF-VFV-12 — Installed Boot Transition',
    () => {
      prepareOOBE()

      const session = beginRestartBoot()

      assert.equal(get().phase, 'boot')
      assert.equal(get().restartMode, null)

      assert.strictEqual(
        get().bootSession,
        session,
      )

      assert.equal(
        get().beginInstalledBoot(),
        false,
      )
    },
  )

  test(
    'CRF-VFV-13 — Device Preparation Isolation',
    () => {
      prepareOOBE()

      const session = beginRestartBoot()
      const before = snapshotPreservedState()

      assert.equal(
        get().beginDevicePreparation(session),
        false,
      )

      assert.equal(
        get().beginShellProvisioning(session),
        false,
      )

      assert.equal(
        get().completeDevicePreparation(session),
        false,
      )

      assert.equal(
        get().completeFirstExperienceBoot(session),
        false,
      )

      assert.equal(get().phase, 'boot')

      assertPreservedState(before)
    },
  )

  test(
    'CRF-VFV-14 — Premature Completion Rejection',
    () => {
      prepareOOBE()

      const session = requestRestart()

      assert.equal(
        get().completeOOBERestartBoot(session),
        false,
      )

      assert.equal(get().phase, 'restart')
    },
  )

  test(
    'CRF-VFV-15 — Stale Session Rejection',
    () => {
      prepareOOBE()

      const session = beginRestartBoot()

      const staleSession = {
        ...session,
      }

      assert.equal(
        get().completeOOBERestartBoot(staleSession),
        false,
      )

      assert.strictEqual(
        get().bootSession,
        session,
      )

      assert.equal(get().phase, 'boot')
    },
  )

  test(
    'CRF-VFV-16 — Foreign Context Rejection',
    () => {
      prepareOOBE()

      const session = beginRestartBoot()

      for (const context of [
        'installation-media',
        'installed-system',
        'first-experience',
      ]) {
        const foreignSession = {
          ...session,
          context,
        }

        set({
          bootSession: foreignSession,
        })

        assert.equal(
          get().completeOOBERestartBoot(
            foreignSession,
          ),
          false,
        )

        assert.equal(get().phase, 'boot')
      }
    },
  )

  test(
    'CRF-VFV-17 — Successful OOBE Re-entry',
    () => {
      prepareOOBE()

      const session = beginRestartBoot()

      assert.equal(
        get().completeOOBERestartBoot(session),
        true,
      )

      assert.equal(get().phase, 'oobe')
      assert.equal(get().bootSession, null)
      assert.equal(get().restartMode, null)
    },
  )

  test(
    'CRF-VFV-18 — Duplicate Completion Rejection',
    () => {
      prepareOOBE()

      const session = beginRestartBoot()

      assert.equal(
        get().completeOOBERestartBoot(session),
        true,
      )

      const before = get()

      assert.equal(
        get().completeOOBERestartBoot(session),
        false,
      )

      assert.strictEqual(get(), before)
    },
  )

  test(
    'CRF-VFV-19 — Consecutive Restart Lifecycle',
    () => {
      prepareOOBE()

      activateBypassPolicy()

      const before = snapshotPreservedState()

      let previousSession = null

      for (let index = 0; index < 10; index++) {
        const session = beginRestartBoot()

        assert.notStrictEqual(
          session,
          previousSession,
        )

        if (previousSession !== null) {
          assert.equal(
            get().completeOOBERestartBoot(
              previousSession,
            ),
            false,
          )
        }

        assert.equal(
          get().completeOOBERestartBoot(session),
          true,
        )

        assert.equal(get().phase, 'oobe')

        assertPreservedState(before)

        previousSession = session
      }
    },
  )

  test(
    'CRF-VFV-20 — Full System Reset Isolation',
    () => {
      const shell = prepareOOBE()

      activateBypassPolicy()

      const session = beginRestartBoot()

      get().resetSystem()

      assert.equal(
        get().phase,
        'experience-configuration',
      )

      assert.equal(get().bootSession, null)
      assert.equal(get().restartMode, null)

      assert.equal(
        get().setupEdition.installationTarget,
        null,
      )

      assert.equal(
        get().shells[shell],
        'unavailable',
      )

      assert.equal(
        get().oobeProvisioningPolicy.mode,
        'undetermined',
      )

      assert.equal(
        get().oobeProvisioningPolicy.bypassNROEnabled,
        false,
      )

      assert.equal(
        get().completeOOBERestartBoot(session),
        false,
      )
    },
  )

  test(
    'CRF-VFV-21 — Persistence Isolation',
    () => {
      prepareOOBE()

      activateBypassPolicy()

      const storageKey =
        'wcos-refresh-system-state'

      memoryStorage.removeItem(storageKey)

      const session = requestRestart()

      function verifyPersistedState() {
        const serialized =
          memoryStorage.getItem(storageKey)

        assert.ok(serialized)

        const persisted =
          JSON.parse(serialized)

        assert.deepEqual(
          Object.keys(persisted.state).sort(),
          ['preferences'],
        )

        assert.deepEqual(
          persisted.state.preferences,
          get().preferences,
        )

        assert.equal(
          persisted.state.bootSession,
          undefined,
        )

        assert.equal(
          persisted.state.oobeProvisioningPolicy,
          undefined,
        )

        assert.equal(
          persisted.state.restartMode,
          undefined,
        )

        assert.equal(
          persisted.state.phase,
          undefined,
        )
      }

      verifyPersistedState()

      assert.equal(
        get().beginInstalledBoot(),
        true,
      )

      verifyPersistedState()

      assert.equal(
        get().completeOOBERestartBoot(session),
        true,
      )

      verifyPersistedState()
    },
  )

  const passed = results.filter(
    result => result.Result === 'PASS',
  ).length

  const failed = results.length - passed

  console.log(`
========================================
Passed: ${passed}
Failed: ${failed}
Total: ${passed}/${results.length}
CONTEXTUAL RESTART FOUNDATION CERTIFICATION: ${
  failed === 0 ? 'PASS' : 'FAIL'
}
========================================
`)

  if (failed > 0) {
    process.exitCode = 1
  }
} finally {
  try {
    if (server) {
      await server.close()
    }
  } finally {
    if (originalStorage) {
      Object.defineProperty(
        globalThis,
        'localStorage',
        originalStorage,
      )
    } else {
      delete globalThis.localStorage
    }

    if (originalWindow) {
      Object.defineProperty(
        globalThis,
        'window',
        originalWindow,
      )
    } else {
      delete globalThis.window
    }
  }
}
