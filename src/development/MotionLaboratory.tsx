
import { useState } from 'react'

import { AnimatedSurface } from
  '../design-system/motion/AnimatedSurface'

import type { MotionPresetName } from
  '../design-system/motion/motion.presets'

interface MotionLaboratoryProps {
  reducedMotion: boolean
}

const presets: {
  value: MotionPresetName
  label: string
}[] = [
  { value: 'fade', label: 'Fade' },
  { value: 'setup', label: 'Windows Setup' },
  { value: 'oobe', label: 'OOBE' },
  { value: 'window', label: 'Window' },
  { value: 'shell', label: 'Shell Component' },
  { value: 'dialog', label: 'Content Dialog' },
  { value: 'flyout', label: 'Flyout' },
  {
    value: 'liveTransition',
    label: 'Live Transition',
  },
]

export function MotionLaboratory({
  reducedMotion,
}: MotionLaboratoryProps) {
  const [visible, setVisible] = useState(false)

  const [preset, setPreset] =
    useState<MotionPresetName>('window')

  return (
    <section
      className="wcos-solid p-6"
      style={{
        borderRadius:
          'var(--wcos-radius-standard)',
      }}
    >
      {/* LABORATORY HEADER */}

      <h2
        className="font-semibold"
        style={{
          fontSize: 'var(--wcos-text-subtitle)',
        }}
      >
        WCOS Motion Laboratory
      </h2>

      <p className="mt-2 opacity-75">
        Motion Engine — Development Preview
      </p>

      {/* CONTROLS */}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex flex-wrap items-center gap-2">
          Motion Preset:

          <select
            value={preset}
            disabled={visible}
            onChange={(event) =>
              setPreset(
                event.target.value as MotionPresetName,
              )
            }
            className="wcos-solid rounded px-3 py-2"
          >
            {presets.map((item) => (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() =>
            setVisible((current) => !current)
          }
          className="wcos-solid rounded px-4 py-2"
        >
          {visible ? 'Hide Surface' : 'Show Surface'}
        </button>
      </div>

      <p
        className="mt-3"
        style={{
          color: 'var(--wcos-text-secondary)',
          fontSize: 'var(--wcos-text-caption)',
        }}
      >
        Effective Motion:{' '}
        {reducedMotion ? 'Reduced' : 'Full'}
      </p>

      {/* PREVIEW AREA */}

      <div
        className="relative mt-5 flex min-h-72 items-center justify-center overflow-hidden p-4"
        style={{
          borderRadius:
            'var(--wcos-radius-standard)',

          background: `
            radial-gradient(
              ellipse at 20% 20%,
              #79c9f5,
              transparent 50%
            ),
            linear-gradient(
              135deg,
              #245db5,
              #102342
            )
          `,
        }}
      >
        <AnimatedSurface
          visible={visible}
          reducedMotion={reducedMotion}
          preset={preset}
          className="wcos-acrylic wcos-elevation-high w-full max-w-sm"
          style={{
            borderRadius:
              'var(--wcos-radius-standard)',
          }}
        >
          {/* SIMULATED TITLE BAR */}

          <div
            className="flex items-center justify-between gap-3 px-4 py-3"
            style={{
              borderBottom:
                '1px solid var(--wcos-divider)',
            }}
          >
            <span>WCOS Preview</span>

            <button
              type="button"
              aria-label="Close preview"
              onClick={() => setVisible(false)}
              className="rounded px-2 py-1 hover:bg-white/10"
            >
              ✕
            </button>
          </div>

          {/* SURFACE CONTENT */}

          <div className="p-6">
            <h3
              className="font-semibold"
              style={{
                fontSize:
                  'var(--wcos-text-subtitle)',
              }}
            >
              Motion Engine
            </h3>

            <p className="mt-2 opacity-75">
              Testing the {preset} animation.
            </p>
          </div>
        </AnimatedSurface>
      </div>
    </section>
  )
}
