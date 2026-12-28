import { useSyncExternalStore } from 'react'

import type { ShellWindow } from './desktop.types'

export interface ShellViewport {
  readonly width: number
  readonly height: number
  /* Pixels per unit of the 1920 × 1080 concept; the same as --u. */
  readonly unit: number
  readonly bar: number
}

function measure(): ShellViewport {
  const { innerWidth: width, innerHeight: height } = window
  const unit = Math.max(.74, Math.min(2, width / 1920, height / 1080))
  return { width, height, unit, bar: 75 * unit }
}

let current: ShellViewport | null = null

export function getViewport(): ShellViewport {
  if (!current || current.width !== window.innerWidth || current.height !== window.innerHeight) {
    current = measure()
  }
  return current
}

/* Real bounds of a window, also when it is snapped or maximised. */
export function windowBox(win: ShellWindow, view: ShellViewport) {
  const height = view.height - view.bar
  if (win.snap === 'maximized') return { x: 0, y: 0, width: view.width, height }
  if (win.snap) return { x: win.snap === 'right' ? view.width / 2 : 0, y: 0, width: view.width / 2, height }
  return { x: win.x, y: win.y, width: win.width, height: win.height }
}

function subscribe(notify: () => void) {
  window.addEventListener('resize', notify)
  return () => window.removeEventListener('resize', notify)
}

export const useViewport = () => useSyncExternalStore(subscribe, getViewport)
