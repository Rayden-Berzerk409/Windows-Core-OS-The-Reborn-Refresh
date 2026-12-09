import { useTranslation } from 'react-i18next'
import { getSetupErrorMetadata } from '../../../../core/setup-errors'
import type { SetupErrorId, SetupErrorMetadata } from '../../../../core/setup-errors'

export interface SetupErrorPresentation {
  title: string
  subtitle: string
  description: string
  recoveryLabel: string
  metadata: SetupErrorMetadata
}

export function useSetupErrorPresentation(errorId: SetupErrorId): SetupErrorPresentation {
  const { t } = useTranslation('setup')
  const metadata = getSetupErrorMetadata(errorId)

  return {
    title: t(metadata.localization.title),
    subtitle: t(metadata.localization.subtitle),
    description: t(metadata.localization.description),
    recoveryLabel: t(`errors.actions.${metadata.recovery.action}`),
    metadata,
  }
}
