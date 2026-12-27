
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const server = await createServer({
  server: {
    middlewareMode: true,
    hmr: false,
  },
  appType: 'custom',
})

const results = []

try {
  const {
    resolveOOBEKeyboardShortcut,
  } = await server.ssrLoadModule(
    '/src/features/oobe/hooks/oobe-keyboard-shortcuts.ts',
  )

  function createEvent(overrides = {}) {
    return {
      key: 'F10',
      shiftKey: true,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      isComposing: false,
      ...overrides,
    }
  }

  function test(name, callback) {
    try {
      callback()

      results.push({
        Test: name,
        Result: 'PASS',
      })
    } catch (error) {
      results.push({
        Test: name,
        Result: 'FAIL',
      })

      console.error(name, error.message)
    }
  }

  const expected =
    'activate-command-prompt'

  test('KSF-01 — Canonical Shift + F10', () => {
    assert.equal(
      resolveOOBEKeyboardShortcut(createEvent()),
      expected,
    )
  })

  test('KSF-02 — F10 Without Shift', () => {
    assert.equal(
      resolveOOBEKeyboardShortcut(
        createEvent({ shiftKey: false }),
      ),
      null,
    )
  })

  test('KSF-03 — Shift + F9 Rejection', () => {
    assert.equal(
      resolveOOBEKeyboardShortcut(
        createEvent({ key: 'F9' }),
      ),
      null,
    )
  })

  test('KSF-04 — Shift + F11 Rejection', () => {
    assert.equal(
      resolveOOBEKeyboardShortcut(
        createEvent({ key: 'F11' }),
      ),
      null,
    )
  })

  test('KSF-05 — Control Modifier Rejection', () => {
    assert.equal(
      resolveOOBEKeyboardShortcut(
        createEvent({ ctrlKey: true }),
      ),
      null,
    )
  })

  test('KSF-06 — Alt Modifier Rejection', () => {
    assert.equal(
      resolveOOBEKeyboardShortcut(
        createEvent({ altKey: true }),
      ),
      null,
    )
  })

  test('KSF-07 — Meta Modifier Rejection', () => {
    assert.equal(
      resolveOOBEKeyboardShortcut(
        createEvent({ metaKey: true }),
      ),
      null,
    )
  })

  test('KSF-08 — IME Composition Isolation', () => {
    assert.equal(
      resolveOOBEKeyboardShortcut(
        createEvent({ isComposing: true }),
      ),
      null,
    )
  })

  test('KSF-09 — Regular Keyboard Isolation', () => {
    for (const key of [
      'Enter',
      'Tab',
      'Escape',
      'ArrowUp',
      'ArrowDown',
      'ContextMenu',
      'a',
    ]) {
      assert.equal(
        resolveOOBEKeyboardShortcut(
          createEvent({ key }),
        ),
        null,
      )
    }
  })

  test('KSF-10 — Multiple Modifier Rejection', () => {
    assert.equal(
      resolveOOBEKeyboardShortcut(
        createEvent({
          ctrlKey: true,
          altKey: true,
          metaKey: true,
        }),
      ),
      null,
    )
  })

  test('KSF-11 — Input Immutability', () => {
    const event = Object.freeze(createEvent())

    assert.equal(
      resolveOOBEKeyboardShortcut(event),
      expected,
    )

    assert.deepEqual(event, createEvent())
  })

  test('KSF-12 — Deterministic Resolution', () => {
    for (let i = 0; i < 500; i++) {
      assert.equal(
        resolveOOBEKeyboardShortcut(
          createEvent(),
        ),
        expected,
      )

      assert.equal(
        resolveOOBEKeyboardShortcut(
          createEvent({ shiftKey: false }),
        ),
        null,
      )
    }
  })

  console.log(
    '\n========================================',
  )
  console.log(
    'WCOS KEYBOARD SHORTCUT FOUNDATION V1.0',
  )
  console.log(
    '========================================',
  )

  console.table(results)

  const passed = results.filter(
    result => result.Result === 'PASS',
  ).length

  const failed = results.length - passed

  console.log(`Passed: ${passed}`)
  console.log(`Failed: ${failed}`)
  console.log(`Total: ${passed}/${results.length}`)

  console.log(
    'KEYBOARD SHORTCUT FOUNDATION: ' +
      (failed === 0 ? 'PASS' : 'FAIL'),
  )

  if (failed > 0) {
    process.exitCode = 1
  }
} finally {
  await server.close()
}
