
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const results = []

const server = await createServer({
  server: {
    middlewareMode: true,
    hmr: false,
  },
  appType: 'custom',
})

try {
  const {
    getPostBootProgress,
    getFirstExperienceProgress,
  } = await server.ssrLoadModule(
    '/src/core/boot/device-preparation-timeline.ts',
  )

  function test(name, callback) {
    try {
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

  function collectStages(
    mode,
    first,
    skipInitialWait = false,
  ) {
    const stages = []

    let elapsed = 0

    for (let index = 0; index < 20; index++) {
      const progress = getPostBootProgress(
        mode,
        first,
        elapsed,
        skipInitialWait,
      )

      if (progress.completed) {
        return {
          stages,
          totalMs: progress.totalMs,
        }
      }

      stages.push(progress.stage)

      assert.ok(
        progress.nextBoundaryMs > elapsed,
        'Invalid timeline boundary',
      )

      elapsed = progress.nextBoundaryMs
    }

    throw new Error('Timeline did not complete')
  }

  const originalStages = [
    'oem-power-on',
    'boot-manager-loading',
    'ring-only',
    'blackout',
    'oem-reveal',
    'initial-wait',
  ]

  const contextualStages =
  originalStages.slice(0, -2)

  console.log(`
========================================
WCOS CONTEXTUAL BOOT INTEGRATION V1.0
FUNCTIONAL CERTIFICATION
========================================
`)

  test('CBI-VFV-01 â€” Authentic Installed Boot', () => {
    assert.deepEqual(
      collectStages('authentic', true),
      {
        stages: originalStages,
        totalMs: 36560,
      },
    )
  })

  test('CBI-VFV-02 â€” Express Installed Boot', () => {
    assert.deepEqual(
      collectStages('express', true),
      {
        stages: originalStages,
        totalMs: 9200,
      },
    )
  })

  test('CBI-VFV-03 â€” Authentic First Experience', () => {
    assert.deepEqual(
      collectStages('authentic', false),
      {
        stages: originalStages,
        totalMs: 30600,
      },
    )
  })

  test('CBI-VFV-04 â€” Express First Experience', () => {
    assert.deepEqual(
      collectStages('express', false),
      {
        stages: originalStages,
        totalMs: 9200,
      },
    )
  })

  test('CBI-VFV-05 â€” Authentic Contextual Restart', () => {
    assert.deepEqual(
      collectStages('authentic', false, true),
      {
        stages: contextualStages,
        totalMs: 14000,
      },
    )
  })

  test('CBI-VFV-06 â€” Express Contextual Restart', () => {
    assert.deepEqual(
      collectStages('express', false, true),
      {
        stages: contextualStages,
        totalMs: 5000,
      },
    )
  })

  test('CBI-VFV-07 â€” Initial Preparation Protection', () => {
    for (const mode of ['authentic', 'express']) {
      assert.deepEqual(
        collectStages(mode, true, true),
        collectStages(mode, true, false),
      )
    }
  })

  test('CBI-VFV-08 â€” Authentic Completion Boundary', () => {
    const before = getPostBootProgress(
      'authentic', false, 13999, true,
    )

    const after = getPostBootProgress(
      'authentic', false, 14000, true,
    )

    assert.equal(before.stage, 'blackout')
    assert.equal(before.completed, false)
    assert.equal(after.completed, true)
    assert.equal(after.nextBoundaryMs, null)
  })

  test('CBI-VFV-09 â€” Express Completion Boundary', () => {
    const before = getPostBootProgress(
      'express', false, 4999, true,
    )

    const after = getPostBootProgress(
      'express', false, 5000, true,
    )

    assert.equal(before.stage, 'blackout')
    assert.equal(before.completed, false)
    assert.equal(after.completed, true)
    assert.equal(after.nextBoundaryMs, null)
  })

  test('CBI-VFV-10 â€” Authentic Handover Preservation', () => {
    assert.equal(
      getFirstExperienceProgress(
        'authentic', 4999,
      ).completed,
      false,
    )

    assert.equal(
      getFirstExperienceProgress(
        'authentic', 5000,
      ).completed,
      true,
    )
  })

  test('CBI-VFV-11 â€” Express Handover Preservation', () => {
    assert.equal(
      getFirstExperienceProgress(
        'express', 1499,
      ).completed,
      false,
    )

    assert.equal(
      getFirstExperienceProgress(
        'express', 1500,
      ).completed,
      true,
    )
  })

  test('CBI-VFV-12 â€” Backward Compatibility', () => {
    for (const mode of ['authentic', 'express']) {
      for (const first of [true, false]) {
        for (let elapsed = 0; elapsed <= 40000; elapsed += 100) {
          assert.deepEqual(
            getPostBootProgress(
              mode, first, elapsed,
            ),
            getPostBootProgress(
              mode, first, elapsed, false,
            ),
          )
        }
      }
    }
  })

  test('CBI-VFV-13 â€” Timeline Isolation', () => {
    for (let index = 0; index < 100; index++) {
      collectStages('authentic', false, true)
      collectStages('express', false, true)

      assert.deepEqual(
        collectStages('authentic', false),
        {
          stages: originalStages,
          totalMs: 30600,
        },
      )

      assert.deepEqual(
        collectStages('express', false),
        {
          stages: originalStages,
          totalMs: 9200,
        },
      )
    }
  })

  test('CBI-VFV-14 â€” Contextual Duration Reduction', () => {
    assert.equal(
      collectStages('authentic', false).totalMs -
      collectStages('authentic', false, true).totalMs,
      16600,
    )

    assert.equal(
      collectStages('express', false).totalMs -
      collectStages('express', false, true).totalMs,
      4200,
    )
  })
  test('CBI-VFV-15 â€” OEM Reveal Isolation', () => {
  for (const mode of ['authentic', 'express']) {
    const contextual = collectStages(
      mode, false, true,
    )

    assert.equal(
      contextual.stages.includes('oem-reveal'),
      false,
    )

    assert.equal(
      contextual.stages.includes('initial-wait'),
      false,
    )

    assert.equal(
      collectStages(mode, false)
        .stages.includes('oem-reveal'),
      true,
    )

    assert.equal(
      collectStages(mode, true)
        .stages.includes('oem-reveal'),
      true,
    )
  }
})

test('CBI-VFV-16 â€” Authentic Extended Blackout', () => {
  const progress = getPostBootProgress(
    'authentic', false, 11000, true,
  )

  assert.equal(progress.stage, 'blackout')
  assert.equal(progress.nextBoundaryMs, 14000)
  assert.equal(progress.completed, false)
})

test('CBI-VFV-17 â€” Express Extended Blackout', () => {
  const progress = getPostBootProgress(
    'express', false, 3000, true,
  )

  assert.equal(progress.stage, 'blackout')
  assert.equal(progress.nextBoundaryMs, 5000)
  assert.equal(progress.completed, false)
})

test('CBI-VFV-18 â€” Original Blackout Preservation', () => {
  for (const first of [true, false]) {
    const authentic = getPostBootProgress(
      'authentic', first, 11000,
    )

    const express = getPostBootProgress(
      'express', first, 3000,
    )

    assert.equal(authentic.stage, 'blackout')
    assert.equal(authentic.nextBoundaryMs, 11200)

    assert.equal(express.stage, 'blackout')
    assert.equal(express.nextBoundaryMs, 3200)
  }
})
  const passed = results.filter(
    result => result.Result === 'PASS',
  ).length

  const failed = results.length - passed

  console.log(`
========================================
Passed: ${passed}
Failed: ${failed}
Total: ${passed}/${results.length}
CONTEXTUAL BOOT CERTIFICATION: ${
  failed === 0 ? 'PASS' : 'FAIL'
}
========================================
`)

  if (failed > 0) {
    process.exitCode = 1
  }
} finally {
  await server.close()
}
