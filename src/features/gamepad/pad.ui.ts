import { useEffect, useRef } from 'react'
import { create } from 'zustand'

import { listenPad, type PadListener } from '../../core/gamepad/gamepad'

/* The field the on-screen keyboard writes to. */
export const usePadUI = create<{ field: HTMLInputElement | null; type: (field: HTMLInputElement | null) => void }>()(set => ({
  field: null,
  type: field => set({ field }),
}))

/* Buttons of a screen. Return true to keep one from going any further. */
export function usePadButtons(listener: PadListener, enabled = true) {
  const latest = useRef(listener)
  useEffect(() => { latest.current = listener })
  useEffect(() => {
    if (!enabled) return
    return listenPad((button, phase) => latest.current(button, phase))
  }, [enabled])
}
