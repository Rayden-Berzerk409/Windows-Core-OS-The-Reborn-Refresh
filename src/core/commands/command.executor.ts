
import type {
  VirtualCommandResult,
} from './command.types'

import type {
  VirtualCommandExecutionContext,
  VirtualCommandExecutionResult,
} from './command.execution.types'

/* ========================================
   WCOS Virtual Command Execution
   Engine V1.0
   ======================================== */

export function executeVirtualCommand(
  result: VirtualCommandResult,
  context: VirtualCommandExecutionContext,
): VirtualCommandExecutionResult {
  if (result.status === 'empty') {
    return {
      status: 'ignored',
      reason: 'empty',
    }
  }

  if (result.status === 'unrecognized') {
    return {
      status: 'ignored',
      reason: 'unrecognized',
    }
  }

  if (!context.enabled) {
    return {
      status: 'rejected',
      reason: 'execution-disabled',
    }
  }

  if (!context.isOOBESessionActive()) {
    return {
      status: 'rejected',
      reason: 'inactive-oobe-session',
    }
  }

  switch (result.intent) {
    case 'activate-bypass-nro': {
      if (
        result.commandId !== 'oobe-bypass-nro'
      ) {
        return {
          status: 'rejected',
          reason: 'unsupported-intent',
        }
      }

      const accepted =
        context.activateBypassNRO()

      if (!accepted) {
        return {
          status: 'rejected',
          reason: 'activation-rejected',
        }
      }

      return {
        status: 'executed',
        commandId: result.commandId,
        intent: result.intent,
        effect: 'contextual-restart',
      }
    }

    default:
      return {
        status: 'rejected',
        reason: 'unsupported-intent',
      }
  }
}
