
/* ========================================
   WCOS OOBE Keyboard Shortcut Foundation
   Shortcut Resolver V1.0
   ======================================== */

export type OOBEKeyboardShortcut =
  | 'activate-command-prompt'

export type OOBEKeyboardShortcutEvent = Pick<
  KeyboardEvent,
  | 'key'
  | 'shiftKey'
  | 'ctrlKey'
  | 'altKey'
  | 'metaKey'
  | 'isComposing'
>

export function resolveOOBEKeyboardShortcut(
  event: OOBEKeyboardShortcutEvent,
): OOBEKeyboardShortcut | null {
  if (event.isComposing) {
    return null
  }

  if (
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  ) {
    return null
  }

  if (
    event.shiftKey &&
    event.key === 'F10'
  ) {
    return 'activate-command-prompt'
  }

  return null
}
