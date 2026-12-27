
import { useEffect } from 'react'

import {
  resolveOOBEKeyboardShortcut,
} from './oobe-keyboard-shortcuts'

/* ========================================
   WCOS OOBE Keyboard Shortcut Foundation
   React Integration Hook V1.0
   ======================================== */

interface UseOOBEKeyboardShortcutsOptions {
  enabled: boolean

  onActivateCommandPrompt: () => void
}

export function useOOBEKeyboardShortcuts({
  enabled,
  onActivateCommandPrompt,
}: UseOOBEKeyboardShortcutsOptions) {
  useEffect(() => {
    if (!enabled) {
      return
    }

    function handleKeyDown(
      event: KeyboardEvent,
    ) {
      const shortcut =
        resolveOOBEKeyboardShortcut(event)

      if (
        shortcut !==
        'activate-command-prompt'
      ) {
        return
      }

      if (event.cancelable) {
        event.preventDefault()
      }

      event.stopPropagation()

      if (event.repeat) {
        return
      }

      onActivateCommandPrompt()
    }

    window.addEventListener(
      'keydown',
      handleKeyDown,
      true,
    )

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown,
        true,
      )
    }
  }, [
    enabled,
    onActivateCommandPrompt,
  ])
}
