
import type { Transition } from 'motion/react'

import type {
  MotionPresetName,
} from './motion.presets'

const durationTokens: Record<
  MotionPresetName,
  string
> = {
  fade: '--wcos-motion-standard',
  setup: '--wcos-motion-setup',
  oobe: '--wcos-motion-oobe',
  window: '--wcos-motion-window',
  shell: '--wcos-motion-shell',
  dialog: '--wcos-motion-dialog',
  flyout: '--wcos-motion-context-menu',
  liveTransition: '--wcos-motion-live-transition',
}

/* READ CSS TOKEN */

function readToken(
  token: string,
  fallback: string,
): string {
  if (typeof document === 'undefined') {
    return fallback
  }

  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(token)
      .trim() || fallback
  )
}

/* CONVERT CSS TIME TO SECONDS */

function toSeconds(value: string): number {
  const time = Number.parseFloat(value)

  if (!Number.isFinite(time)) {
    return 0
  }

  if (value.endsWith('ms')) {
    return time / 1000
  }

  return time
}

/* RESOLVE TRANSITION */

export function resolveMotionTransition(
  preset: MotionPresetName,
  reducedMotion: boolean,
): Transition {
  if (reducedMotion) {
    return {
      duration: 0,
    }
  }

  const duration = toSeconds(
    readToken(
      durationTokens[preset],
      '250ms',
    ),
  )

  const curve = readToken(
    '--wcos-ease-balanced',
    'cubic-bezier(0.16, 1, 0.3, 1)',
  )

  const values = curve.match(
    /-?\d*\.?\d+/g,
  )?.map(Number)

  const ease: [number, number, number, number] =
    values?.length === 4
      ? [
          values[0],
          values[1],
          values[2],
          values[3],
        ]
      : [0.16, 1, 0.3, 1]

  if (preset === 'shell') {
    return {
      duration,
      ease,

      opacity: {
        duration: toSeconds(
          readToken(
            '--wcos-motion-shell-opacity',
            '240ms',
          ),
        ),
        ease,
      },
    }
  }

  return {
    duration,
    ease,
  }
}
