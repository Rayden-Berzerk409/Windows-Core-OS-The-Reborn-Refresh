
import type {
  VirtualCommandDefinition,
} from './command.types'

/* ========================================
   WCOS Virtual Command Catalog V1.0
   ======================================== */

export const virtualCommandCatalog:
  readonly VirtualCommandDefinition[] =
  Object.freeze([
    Object.freeze({
      id: 'oobe-bypass-nro',
      syntax: 'OOBE\\BypassNRO',
      intent: 'activate-bypass-nro',
    }),
  ])
