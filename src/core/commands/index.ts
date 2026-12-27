
export type {
  VirtualCommandId,
  VirtualCommandIntent,
  VirtualCommandDefinition,
  VirtualCommandResult,
} from './command.types'

export {
  virtualCommandCatalog,
} from './command.catalog'

export {
  normalizeVirtualCommand,
  interpretVirtualCommand,
} from './command.interpreter'


export type {
  VirtualCommandExecutionError,
  VirtualCommandExecutionResult,
  VirtualCommandExecutionContext,
  VirtualCommandExecutor,
} from './command.execution.types'

export {
  executeVirtualCommand,
} from './command.executor'
