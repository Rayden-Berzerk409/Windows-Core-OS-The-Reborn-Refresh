import type { OEMProfileId } from './boot.types'

/* What each maker answers to while its logo is on the screen, and what the
   logo screen says about it. Most laptops say nothing. */
export interface OEMStartupKeys {
  readonly boot: readonly string[]
  readonly setup: readonly string[]
  /* A key that stops the start and offers the others. */
  readonly interrupt?: string
  readonly recovery?: string
  /* The firmware always speaks English. */
  readonly hint?: { readonly place: 'top-right' | 'bottom'; readonly lines: readonly string[] }
}

const usual = { boot: ['F12'], setup: ['F2'] } as const

export const oemKeys: Record<OEMProfileId, OEMStartupKeys> = {
  dynabook: { ...usual, hint: { place: 'bottom', lines: ['Press F2 for Setup, F12 for Boot Manager'] } },
  hp: { boot: ['F9'], setup: ['F10'], interrupt: 'Escape', recovery: 'F11' },
  lenovo: { boot: ['F12'], setup: ['F1'], interrupt: 'Enter', hint: { place: 'bottom', lines: ['To interrupt normal startup, press Enter'] } },
  asus: { boot: ['Escape'], setup: ['F2', 'Delete'] },
  acer: usual,
  dell: { ...usual, hint: { place: 'top-right', lines: ['F2 = BIOS Setup', 'F12 = One Time Boot Menu'] } },
  msi: { boot: ['F11'], setup: ['Delete'], hint: { place: 'bottom', lines: ['Press DEL key to enter Setup Menu, F11 to enter Boot Menu'] } },
  // A Surface uses its volume buttons; the others are for keyboards without them.
  surface: { boot: ['AudioVolumeDown', 'F12'], setup: ['AudioVolumeUp', 'F2'] },
  'generic-wcos': usual,
}

export const keyLabel = (key: string) => ({ Escape: 'Esc', Delete: 'Del' })[key] ?? key
