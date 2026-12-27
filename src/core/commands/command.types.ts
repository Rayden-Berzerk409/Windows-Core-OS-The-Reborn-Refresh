
/* ========================================
   WCOS Virtual Command Environment
   Command Type System V1.0
   ======================================== */

export type VirtualCommandId =
  | 'oobe-bypass-nro'

export type VirtualCommandIntent =
  | 'activate-bypass-nro'

export interface VirtualCommandDefinition {
  readonly id: VirtualCommandId
  readonly syntax: string
  readonly intent: VirtualCommandIntent
}

export type VirtualCommandResult =
  | {
      readonly status: 'empty'
    }
  | {
      readonly status: 'recognized'
      readonly commandId: VirtualCommandId
      readonly intent: VirtualCommandIntent
    }
  | {
      readonly status: 'unrecognized'
      readonly input: string
    }
