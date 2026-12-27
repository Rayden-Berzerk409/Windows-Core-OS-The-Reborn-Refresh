
import assert from 'node:assert/strict'
import { createServer } from 'vite'

/* ========================================
   WCOS Virtual Command Execution Engine
   Functional Certification V1.0
   ======================================== */

let server
let passed = 0
let failed = 0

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
  server = await createServer({
    server: {
      middlewareMode: true,
      hmr: false,
    },
    appType: 'custom',
  })

  const {
    interpretVirtualCommand,
    executeVirtualCommand,
  } = await server.ssrLoadModule(
    '/src/core/commands/index.ts',
  )

  const canonicalCommand = 'OOBE\\BypassNRO'

  const expectedExecution = {
    status: 'executed',
    commandId: 'oobe-bypass-nro',
    intent: 'activate-bypass-nro',
    effect: 'contextual-restart',
  }

  function createContext({
    enabled = true,
    active = true,
    accepted = true,
  } = {}) {
    const calls = {
      session: 0,
      activation: 0,
    }

    const order = []

    const context = {
      enabled,

      isOOBESessionActive: () => {
        calls.session++
        order.push('session')

        return active
      },

      activateBypassNRO: () => {
        calls.activation++
        order.push('activation')

        return accepted
      },
    }

    return {
      context,
      calls,
      order,
    }
  }

  function execute(input, context) {
    return executeVirtualCommand(
      interpretVirtualCommand(input),
      context,
    )
  }

  function assertNoCalls(calls) {
    assert.equal(calls.session, 0)
    assert.equal(calls.activation, 0)
  }

  function assertIgnored(input, reason) {
    const { context, calls } = createContext()

    assert.deepEqual(
      execute(input, context),
      {
        status: 'ignored',
        reason,
      },
    )

    assertNoCalls(calls)
  }

  console.log('\n========================================')
  console.log('WCOS VIRTUAL COMMAND EXECUTION V1.0')
  console.log('FUNCTIONAL CERTIFICATION')
  console.log('========================================\n')

  test('VCE-VFV-01', 'Empty Input Isolation', () => {
    assertIgnored('', 'empty')
  })

  test('VCE-VFV-02', 'Whitespace Input Isolation', () => {
    assertIgnored('   \t  ', 'empty')
  })

  test('VCE-VFV-03', 'Unknown Command Isolation', () => {
    assertIgnored('WCOS_UNKNOWN_COMMAND', 'unrecognized')
  })

  test('VCE-VFV-04', 'Unsupported Argument Isolation', () => {
    assertIgnored(
      `${canonicalCommand} /force`,
      'unrecognized',
    )
  })

  test('VCE-VFV-05', 'Command Chaining Isolation', () => {
    for (const separator of ['&', '&&', '|', ';']) {
      assertIgnored(
        `${canonicalCommand} ${separator} restart`,
        'unrecognized',
      )
    }
  })

  test('VCE-VFV-06', 'Execution Disabled Protection', () => {
    const { context, calls } = createContext({
      enabled: false,
    })

    assert.deepEqual(
      execute(canonicalCommand, context),
      {
        status: 'rejected',
        reason: 'execution-disabled',
      },
    )

    assertNoCalls(calls)
  })

  test('VCE-VFV-07', 'Inactive OOBE Session Protection', () => {
    const { context, calls } = createContext({
      active: false,
    })

    assert.deepEqual(
      execute(canonicalCommand, context),
      {
        status: 'rejected',
        reason: 'inactive-oobe-session',
      },
    )

    assert.equal(calls.session, 1)
    assert.equal(calls.activation, 0)
  })

  test('VCE-VFV-08', 'Activation Rejection Handling', () => {
    const { context, calls } = createContext({
      accepted: false,
    })

    assert.deepEqual(
      execute(canonicalCommand, context),
      {
        status: 'rejected',
        reason: 'activation-rejected',
      },
    )

    assert.equal(calls.session, 1)
    assert.equal(calls.activation, 1)
  })

  test('VCE-VFV-09', 'Successful Command Execution', () => {
    const { context, calls } = createContext()

    assert.deepEqual(
      execute(canonicalCommand, context),
      expectedExecution,
    )

    assert.equal(calls.session, 1)
    assert.equal(calls.activation, 1)
  })

  test('VCE-VFV-10', 'Case-Insensitive Execution', () => {
    const { context, calls } = createContext()

    for (const input of [
      'oobe\\bypassnro',
      'OOBE\\BYPASSNRO',
      'OoBe\\ByPaSsNrO',
    ]) {
      assert.deepEqual(
        execute(input, context),
        expectedExecution,
      )
    }

    assert.equal(calls.activation, 3)
  })

  test('VCE-VFV-11', 'Whitespace Normalization', () => {
    const { context, calls } = createContext()

    assert.deepEqual(
      execute(`  \t${canonicalCommand}  `, context),
      expectedExecution,
    )

    assert.equal(calls.activation, 1)
  })

  test('VCE-VFV-12', 'Unsupported Intent Rejection', () => {
    const { context, calls } = createContext()

    const invalidResult = {
      status: 'recognized',
      commandId: 'oobe-bypass-nro',
      intent: 'unsupported-intent',
    }

    assert.deepEqual(
      executeVirtualCommand(invalidResult, context),
      {
        status: 'rejected',
        reason: 'unsupported-intent',
      },
    )

    assert.equal(calls.activation, 0)
  })

  test('VCE-VFV-13', 'Invalid Command Identifier Rejection', () => {
    const { context, calls } = createContext()

    const invalidResult = {
      status: 'recognized',
      commandId: 'unsupported-command',
      intent: 'activate-bypass-nro',
    }

    assert.deepEqual(
      executeVirtualCommand(invalidResult, context),
      {
        status: 'rejected',
        reason: 'unsupported-intent',
      },
    )

    assert.equal(calls.activation, 0)
  })

  test('VCE-VFV-14', 'Authorization Evaluation Order', () => {
    const { context, order } = createContext()

    assert.deepEqual(
      execute(canonicalCommand, context),
      expectedExecution,
    )

    assert.deepEqual(
      order,
      ['session', 'activation'],
    )
  })

  test('VCE-VFV-15', 'Single Activation Invocation', () => {
    const { context, calls } = createContext()

    execute(canonicalCommand, context)

    assert.equal(calls.session, 1)
    assert.equal(calls.activation, 1)
  })

  test('VCE-VFV-16', 'Interpreter Result Immutability', () => {
    const { context } = createContext()

    const result = Object.freeze(
      interpretVirtualCommand(canonicalCommand),
    )

    const before = structuredClone(result)

    assert.deepEqual(
      executeVirtualCommand(result, context),
      expectedExecution,
    )

    assert.deepEqual(result, before)
  })

  test('VCE-VFV-17', 'Execution Context Immutability', () => {
    const { context } = createContext()

    const frozenContext = Object.freeze(context)

    const before = {
      ...frozenContext,
    }

    assert.deepEqual(
      execute(canonicalCommand, frozenContext),
      expectedExecution,
    )

    assert.deepEqual(frozenContext, before)
  })

  test('VCE-VFV-18', 'Laboratory Capability Isolation', () => {
    const laboratoryContext = {
      enabled: false,

      isOOBESessionActive: () => {
        throw new Error(
          'Laboratory session capability invoked.',
        )
      },

      activateBypassNRO: () => {
        throw new Error(
          'Laboratory activation capability invoked.',
        )
      },
    }

    for (let iteration = 0; iteration < 100; iteration++) {
      assert.deepEqual(
        execute(canonicalCommand, laboratoryContext),
        {
          status: 'rejected',
          reason: 'execution-disabled',
        },
      )
    }
  })

  test('VCE-VFV-19', 'Duplicate Execution Protection', () => {
    let active = true
    let activations = 0

    const context = {
      enabled: true,

      isOOBESessionActive: () => active,

      activateBypassNRO: () => {
        activations++
        active = false

        return true
      },
    }

    assert.deepEqual(
      execute(canonicalCommand, context),
      expectedExecution,
    )

    assert.deepEqual(
      execute(canonicalCommand, context),
      {
        status: 'rejected',
        reason: 'inactive-oobe-session',
      },
    )

    assert.equal(activations, 1)
  })

  test('VCE-VFV-20', 'Deterministic Execution Resolution', () => {
    for (let iteration = 0; iteration < 100; iteration++) {
      const { context, calls } = createContext()

      assert.deepEqual(
        execute(canonicalCommand, context),
        expectedExecution,
      )

      assert.equal(calls.session, 1)
      assert.equal(calls.activation, 1)
    }
  })

  console.log('\n========================================')
  console.log(`Passed: ${passed}`)
  console.log(`Failed: ${failed}`)
  console.log(`Total: ${passed}/${passed + failed}`)

  const certified = passed === 20 && failed === 0

  console.log(
    `COMMAND EXECUTION CERTIFICATION: ${
      certified ? 'PASS' : 'FAIL'
    }`,
  )

  console.log('========================================\n')

  if (!certified) {
    process.exitCode = 1
  }
} finally {
  await server?.close()
}
