
import type {
  VirtualCommandId,
  VirtualCommandIntent,
  VirtualCommandResult,
} from './command.types'

/* ========================================
   WCOS Virtual Command Execution
   Type Contracts V1.0
   ======================================== */

export type VirtualCommandExecutionError =
  | 'execution-disabled'
  | 'inactive-oobe-session'
  | 'unsupported-intent'
  | 'activation-rejected'

export type VirtualCommandExecutionResult =
  | {
      readonly status: 'ignored'
      readonly reason: 'empty' | 'unrecognized'
    }
  | {
      readonly status: 'executed'
      readonly commandId: VirtualCommandId
      readonly intent: VirtualCommandIntent
      readonly effect: 'contextual-restart'
    }
  | {
      readonly status: 'rejected'
      readonly reason: VirtualCommandExecutionError
    }

export interface VirtualCommandExecutionContext {
  readonly enabled: boolean

  readonly isOOBESessionActive: () => boolean

  readonly activateBypassNRO: () => boolean
}

export type VirtualCommandExecutor = (
  result: VirtualCommandResult,
) => VirtualCommandExecutionResult
