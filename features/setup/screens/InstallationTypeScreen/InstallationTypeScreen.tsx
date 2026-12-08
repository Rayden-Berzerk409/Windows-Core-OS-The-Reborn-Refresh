
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import {
  isInstallationType,
} from '../../../../core/installation'

import type {
  InstallationType,
} from '../../../../core/installation'

import {
  installationTypeMetadataList,
} from '../../data/setup.installation-types'

import {
  SetupOptionCard,
} from '../../components/SetupControls'

import {
  SetupInstallationIcon,
} from '../../components/SetupInstallationIcon'

import './InstallationTypeScreen.css'

export interface InstallationTypeScreenProps {
  selectedType: InstallationType | null

  onTypeChange: (
    type: InstallationType
  ) => void

  disabled?: boolean
}

export default function InstallationTypeScreen({
  selectedType,
  onTypeChange,
  disabled = false,
}: InstallationTypeScreenProps) {
  const { t } = useTranslation('setup')

  const groupId = useId()

  function handleTypeChange(value: string) {
    if (
      !disabled &&
      isInstallationType(value)
    ) {
      onTypeChange(value)
    }
  }

  return (
    <div className="wcos-installation-type-screen">
      <fieldset
        className="wcos-installation-type-options"
        disabled={disabled}
      >
        <legend
          className="wcos-installation-type-legend"
        >
          {t('installationType.optionsLabel')}
        </legend>

        {installationTypeMetadataList.map(option => (
          <SetupOptionCard
            key={option.id}
            name={groupId}
            value={option.id}
            title={t(option.titleKey)}
            description={t(option.descriptionKey)}
            icon={
              <SetupInstallationIcon
                icon={option.icon}
              />
            }
            checked={selectedType === option.id}
            disabled={disabled}
            onChange={handleTypeChange}
          />
        ))}
      </fieldset>
    </div>
  )
}
