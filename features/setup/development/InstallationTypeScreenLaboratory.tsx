
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type {
  InstallationType,
} from '../../../core/installation'

import type {
  SetupShellIdentity,
} from '../../../assets/setup.assets'

import SetupFramework from '../framework/SetupFramework'

import SetupNavigationButton from
  '../components/SetupNavigation/SetupNavigationButton'

import {
  InstallationTypeScreen,
} from '../screens/InstallationTypeScreen'

export default function InstallationTypeScreenLaboratory() {
  const { t } = useTranslation([
    'setup',
    'common',
  ])

  const [selectedType, setSelectedType] =
    useState<InstallationType | null>(null)

  const [disabled, setDisabled] =
    useState(false)

  const [shell, setShell] =
    useState<SetupShellIdentity>('windows10x')

  function reset() {
    setSelectedType(null)
    setDisabled(false)
  }

  return (
    <SetupFramework
      shell={shell}
      screenKey="installation-type-laboratory"
      title={t('setup:installationType.title')}
      subtitle={t('setup:installationType.subtitle')}
      description={t('setup:installationType.description')}
      onClose={reset}
      auxiliary={
        <SetupNavigationButton
          variant="link"
          onClick={() => setDisabled(value => !value)}
        >
          {disabled ? 'Enable' : 'Disable'}
        </SetupNavigationButton>
      }
      secondary={
        <SetupNavigationButton
          variant="secondary"
          onClick={reset}
        >
          {t('common:actions.back')}
        </SetupNavigationButton>
      }
      primary={
        <SetupNavigationButton
          variant="primary"
          disabled={
            disabled || selectedType === null
          }
          onClick={() => {
            console.log(
              '[WCOS Installation Laboratory]',
              selectedType,
            )
          }}
        >
          {t('common:actions.next')}
        </SetupNavigationButton>
      }
    >
      <InstallationTypeScreen
        selectedType={selectedType}
        disabled={disabled}
        onTypeChange={type => {
          setSelectedType(type)

          console.log(
            '[WCOS] Selected installation type:',
            type,
          )
        }}
      />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          marginTop: 16,
          fontSize: '0.75rem',
        }}
      >
        <label>
          Laboratory Shell:{' '}
          <select
            value={shell}
            onChange={event => {
              setShell(
                event.target.value as SetupShellIdentity
              )
            }}
          >
            <option value="windows10x">
              Windows 10X
            </option>
            <option value="aruba">Aruba</option>
            <option value="scarlett">Scarlett</option>
            <option value="oasis">Oasis</option>
            <option value="kiosk">Kiosk</option>
          </select>
        </label>

        <output aria-live="polite">
          selectedType: {selectedType ?? 'null'}
          {' | '}
          disabled: {String(disabled)}
        </output>
      </div>
    </SetupFramework>
  )
}
