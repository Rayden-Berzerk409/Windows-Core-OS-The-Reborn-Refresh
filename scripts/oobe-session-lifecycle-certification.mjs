
import assert from 'node:assert/strict'
import { createServer } from 'vite'

/* ========================================
   WCOS OOBE SESSION LIFECYCLE
   Functional Certification — V1.0
   ======================================== */

const storage = new Map()

const memoryStorage = {
  getItem: key => storage.get(key) ?? null,

  setItem: (key, value) => {
    storage.set(key, String(value))
  },

  removeItem: key => {
    storage.delete(key)
  },

  clear: () => storage.clear(),
}

const previousDescriptors = {
  localStorage: Object.getOwnPropertyDescriptor(
    globalThis,
    'localStorage',
  ),

  window: Object.getOwnPropertyDescriptor(
    globalThis,
    'window',
  ),
}

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: memoryStorage,
})

Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    localStorage: memoryStorage,
  },
})

let server
let disposeLifecycle = null

const results = []

try {
  server = await createServer({
    server: {
      middlewareMode: true,
    },

    appType: 'custom',
  })

  const { useSystemStore: system } =
    await server.ssrLoadModule(
      '/src/core/state/system.store.ts',
    )

  const { useOOBEStore: oobe } =
    await server.ssrLoadModule(
      '/src/features/oobe/core/oobe.store.ts',
    )

  const { useVirtualNetworkStore: network } =
    await server.ssrLoadModule(
      '/src/core/network/network.store.ts',
    )

  const { initializeOOBESessionLifecycle } =
    await server.ssrLoadModule(
      '/src/features/oobe/core/oobe-session-lifecycle.ts',
    )

  /* CERTIFICATION UTILITIES */

  function register() {
    assert.equal(disposeLifecycle, null)

    disposeLifecycle =
      initializeOOBESessionLifecycle()
  }

  function unregister() {
    disposeLifecycle?.()
    disposeLifecycle = null
  }

  function prepareSession() {
    unregister()

    system.getState().resetSystem()
    oobe.getState().resetSession()
    network.getState().resetNetwork()

    const state = system.getState()
    const shell = Object.keys(state.shells)[0]

    assert.ok(shell)

    system.setState({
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
    })

    assert.equal(
      oobe.getState().initializeSession(),
      true,
    )

    assert.equal(
      oobe.getState().next(),
      true,
    )
  }

  function assertRegionalClean() {
    const state = oobe.getState()

    assert.equal(state.status, 'idle')
    assert.equal(state.currentScreen, 'region')
    assert.deepEqual(state.history, [])

    assert.deepEqual(
      state.configuration.additionalKeyboardLayouts,
      [],
    )
  }

  function assertNetworkClean() {
    const state = network.getState()

    assert.equal(state.status, 'idle')
    assert.equal(state.connectionStage, 'idle')
    assert.deepEqual(state.networks, [])
    assert.equal(state.selectedNetworkId, null)
    assert.equal(state.pendingNetworkId, null)
    assert.equal(state.connection, null)
    assert.equal(state.error, null)
  }

  function assertClean() {
    assertRegionalClean()
    assertNetworkClean()
  }

  function requestRestart() {
    assert.equal(
      system.getState().requestOOBERestart(),
      true,
    )

    assert.equal(
      system.getState().phase,
      'restart',
    )
  }

  async function discoverNetwork(security) {
    assert.equal(
      await network.getState().scanNetworks(),
      true,
    )

    const entry = network.getState().networks.find(
      item =>
        item.available &&
        (
          security === 'open'
            ? item.security === 'open'
            : item.security !== 'open'
        ),
    )

    assert.ok(entry)

    return entry
  }

  async function test(id, name, execute) {
    try {
      prepareSession()

      await execute()

      results.push({
        id,
        name,
        passed: true,
      })

      console.log(
        `${id} - ${name}: PASS`,
      )
    } catch (error) {
      results.push({
        id,
        name,
        passed: false,
      })

      console.error(
        `${id} - ${name}: FAIL`,
      )

      console.error(error)
    } finally {
      unregister()
      network.getState().resetNetwork()
      oobe.getState().resetSession()
      system.getState().resetSystem()
    }
  }

  console.log(`
========================================
WCOS OOBE SESSION LIFECYCLE V1.0
SERVICE ISOLATION CERTIFICATION
========================================
`)

  /* REGISTRATION ISOLATION */

  await test(
    'ORL-VFV-31',
    'Registration Isolation',
    () => {
      const regional = oobe.getState()
      const virtualNetwork = network.getState()

      register()

      assert.equal(oobe.getState(), regional)

      assert.equal(
        network.getState(),
        virtualNetwork,
      )
    },
  )

  /* SAME PHASE ISOLATION */

  await test(
    'ORL-VFV-32',
    'Same Phase Isolation',
    () => {
      register()

      const regional = oobe.getState()
      const virtualNetwork = network.getState()

      system.setState({
        phase: 'oobe',
      })

      assert.equal(oobe.getState(), regional)

      assert.equal(
        network.getState(),
        virtualNetwork,
      )
    },
  )

  /* PREFERENCE MUTATION */

  await test(
    'ORL-VFV-33',
    'Preference Mutation Isolation',
    () => {
      register()

      const regional = oobe.getState()
      const virtualNetwork = network.getState()

      const mode =
        system.getState().preferences.experienceMode

      system.getState().setPreference(
        'experienceMode',
        mode === 'express'
          ? 'authentic'
          : 'express',
      )

      assert.equal(oobe.getState(), regional)

      assert.equal(
        network.getState(),
        virtualNetwork,
      )
    },
  )

  /* REJECTED RESTART */

  await test(
    'ORL-VFV-34',
    'Rejected Restart Isolation',
    () => {
      register()

      system.setState({
        setupEdition: {
          ...system.getState().setupEdition,
          installationTarget: null,
        },
      })

      const regional = oobe.getState()
      const virtualNetwork = network.getState()

      assert.equal(
        system.getState().requestOOBERestart(),
        false,
      )

      assert.equal(
        system.getState().phase,
        'oobe',
      )

      assert.equal(oobe.getState(), regional)

      assert.equal(
        network.getState(),
        virtualNetwork,
      )
    },
  )

  /* CONTEXTUAL EXIT */

  await test(
    'ORL-VFV-35',
    'Contextual Exit Cleanup',
    async () => {
      register()

      const entry =
        await discoverNetwork('open')

      network.getState().selectNetwork(
        entry.id,
      )

      requestRestart()

      assertClean()
    },
  )

  /* NON-OOBE TRANSITIONS */

  await test(
    'ORL-VFV-36',
    'Non-OOBE Transition Isolation',
    () => {
      register()

      requestRestart()

      const regional = oobe.getState()
      const virtualNetwork = network.getState()

      system.getState().beginInstalledBoot()

      assert.equal(
        system.getState().phase,
        'boot',
      )

      assert.equal(oobe.getState(), regional)

      assert.equal(
        network.getState(),
        virtualNetwork,
      )

      const session =
        system.getState().bootSession

      assert.ok(session)

      assert.equal(
        system.getState()
          .completeOOBERestartBoot(session),
        true,
      )

      assert.equal(oobe.getState(), regional)

      assert.equal(
        network.getState(),
        virtualNetwork,
      )
    },
  )

  /* SUBSCRIPTION DISPOSAL */

  await test(
    'ORL-VFV-37',
    'Subscription Disposal',
    () => {
      register()
      unregister()

      const regional = oobe.getState()
      const virtualNetwork = network.getState()

      requestRestart()

      assert.equal(oobe.getState(), regional)

      assert.equal(
        network.getState(),
        virtualNetwork,
      )
    },
  )

  /* SUBSCRIPTION REINITIALIZATION */

  await test(
    'ORL-VFV-38',
    'Subscription Reinitialization',
    () => {
      register()
      unregister()
      register()

      requestRestart()

      assertClean()
    },
  )

  /* STRICTMODE SIMULATION */

  await test(
    'ORL-VFV-39',
    'StrictMode Lifecycle Simulation',
    () => {
      register()
      unregister()
      register()

      let regionalUpdates = 0
      let networkUpdates = 0

      const stopRegional = oobe.subscribe(
        () => regionalUpdates++,
      )

      const stopNetwork = network.subscribe(
        () => networkUpdates++,
      )

      try {
        requestRestart()

        assertClean()

        assert.equal(regionalUpdates, 1)
        assert.equal(networkUpdates, 1)
      } finally {
        stopRegional()
        stopNetwork()
      }
    },
  )

  /* SCAN INVALIDATION */

  await test(
    'ORL-VFV-40',
    'Pending Scan Invalidation',
    async () => {
      register()

      const pending =
        network.getState().scanNetworks()

      assert.equal(
        network.getState().status,
        'scanning',
      )

      requestRestart()

      assertClean()

      assert.equal(await pending, false)

      assertClean()
    },
  )

  /* REQUIREMENTS INVALIDATION */

  await test(
    'ORL-VFV-41',
    'Requirements Check Invalidation',
    async () => {
      register()

      const entry =
        await discoverNetwork('protected')

      const pending =
        network.getState()
          .checkNetworkRequirements(entry.id)

      assert.equal(
        network.getState().connectionStage,
        'checking-requirements',
      )

      requestRestart()

      assertClean()

      assert.equal(await pending, false)

      assertClean()
    },
  )

  /* CONNECTION INVALIDATION */

  await test(
    'ORL-VFV-42',
    'Pending Connection Invalidation',
    async () => {
      register()

      const entry =
        await discoverNetwork('open')

      const pending =
        network.getState().connect(entry.id)

      assert.equal(
        network.getState().connectionStage,
        'establishing-connection',
      )

      requestRestart()

      assertClean()

      assert.equal(await pending, false)

      assertClean()
    },
  )

  /* ESTABLISHED CONNECTION */

  await test(
    'ORL-VFV-43',
    'Established Connection Cleanup',
    async () => {
      register()

      const entry =
        await discoverNetwork('open')

      assert.equal(
        await network.getState()
          .connect(entry.id),
        true,
      )

      assert.ok(
        network.getState().connection,
      )

      requestRestart()

      assertClean()
    },
  )

  /* PERSISTENCE ISOLATION */

  await test(
    'ORL-VFV-44',
    'Persistence Isolation',
    async () => {
      register()

      oobe.getState().selectRegion('en-GB')

      const entry =
        await discoverNetwork('open')

      assert.equal(
        await network.getState()
          .connect(entry.id),
        true,
      )

      const mode =
        system.getState().preferences.experienceMode

      system.getState().setPreference(
        'experienceMode',
        mode,
      )

      const before = memoryStorage.getItem(
        'wcos-refresh-system-state',
      )

      assert.ok(before)

      const persistedBefore =
        JSON.parse(before)

      assert.deepEqual(
        Object.keys(persistedBefore.state),
        ['preferences'],
      )

      requestRestart()

      const after = memoryStorage.getItem(
        'wcos-refresh-system-state',
      )

      assert.ok(after)

      assert.deepEqual(
        JSON.parse(after),
        persistedBefore,
      )

      assert.deepEqual(
        [...storage.keys()],
        ['wcos-refresh-system-state'],
      )

      assertClean()
    },
  )

  /* FULL SYSTEM RESET */

  await test(
    'ORL-VFV-45',
    'Full System Reset Integration',
    async () => {
      register()

      const entry =
        await discoverNetwork('open')

      assert.equal(
        await network.getState()
          .connect(entry.id),
        true,
      )

      system.getState().resetSystem()

      assert.equal(
        system.getState().phase,
        'experience-configuration',
      )

      assert.equal(
        system.getState().bootSession,
        null,
      )

      assert.equal(
        system.getState().restartMode,
        null,
      )

      assertClean()
    },
  )

  /* CERTIFICATION SUMMARY */

  const passed = results.filter(
    result => result.passed,
  ).length

  const failed = results.length - passed

  const certified =
    passed === 15 &&
    failed === 0

  console.log(`
========================================
Passed: ${passed}
Failed: ${failed}
Total: ${passed}/15
OOBE SESSION LIFECYCLE CERTIFICATION:
${certified ? 'PASS' : 'FAIL'}
========================================
`)

  if (!certified) {
    process.exitCode = 1
  }
} finally {
  disposeLifecycle?.()

  try {
    await server?.close()
  } finally {
    for (const key of Object.keys(
      previousDescriptors,
    )) {
      const descriptor =
        previousDescriptors[key]

      if (descriptor) {
        Object.defineProperty(
          globalThis,
          key,
          descriptor,
        )
      } else {
        delete globalThis[key]
      }
    }
  }
}
