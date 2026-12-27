
import {
  virtualCommandCatalog,
} from './command.catalog'

import type {
  VirtualCommandResult,
} from './command.types'

/* ========================================
   WCOS Virtual Command Interpreter V1.0
   ======================================== */

export function normalizeVirtualCommand(
  input: string,
): string {
  return input.trim().toLowerCase()
}

export function interpretVirtualCommand(
  input: string,
): VirtualCommandResult {
  const normalizedInput =
    normalizeVirtualCommand(input)

  if (normalizedInput.length === 0) {
    return {
      status: 'empty',
    }
  }

  const command =
    virtualCommandCatalog.find(
      (entry) =>
        normalizeVirtualCommand(
          entry.syntax,
        ) === normalizedInput,
    )

  if (!command) {
    return {
      status: 'unrecognized',
      input: input.trim(),
    }
  }

  return {
    status: 'recognized',
    commandId: command.id,
    intent: command.intent,
  }
}
