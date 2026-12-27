
import type { TFunction } from 'i18next'

import type {
  VirtualCommandResult,
  VirtualCommandExecutionResult,
} from '../../../../core/commands'

/* ========================================
   WCOS Virtual Command Environment
   Localized Response Resolver V1.0
   ======================================== */

export function resolveCommandResponse(
  result: VirtualCommandResult,
  t: TFunction<'oobe'>,
  execution?: VirtualCommandExecutionResult,
): readonly string[] {

  if (execution?.status === 'rejected') {
    const reason = execution.reason

    return [
      t('commandPrompt.responses.recognized'),

      t(
        `commandPrompt.responses.execution.${reason}`,
      ),

      '',
    ]
  }

  switch (result.status) {
    case 'empty':
      return []

    case 'recognized':
      return [
        t('commandPrompt.responses.recognized'),

        t('commandPrompt.responses.intent', {
          intent: result.intent,
        }),

        '',
      ]

    case 'unrecognized':
      return [
        t('commandPrompt.responses.unrecognized', {
          command: result.input,
        }),

        '',
      ]
  }
}
