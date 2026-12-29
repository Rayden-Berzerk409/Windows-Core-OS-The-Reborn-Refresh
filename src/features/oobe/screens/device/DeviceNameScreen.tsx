import { useId, useState } from 'react'
import { Laptop24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import {
  isValidDeviceName,
  validateDeviceName,
} from '../../../../core/device'
import { useSystemStore } from '../../../../core/state/system.store'
import { oobeAssets } from '../../../../assets/oobe/oobe.assets'
import { useOOBEStore } from '../../core/oobe.store'

import { OOBELayout } from '../../components/OOBELayout'
import { OOBEIllustrationHost } from '../../components/OOBEIllustrationHost'
import { OOBEActionBar } from '../../components/OOBEActionBar'
import { OOBEUtilityBar } from '../../components/OOBEUtilityBar'

import './device-setup.css'

export function DeviceNameScreen() {
  const { t } = useTranslation('oobe')
  const rulesId = useId()
  const errorId = useId()

  const back = useOOBEStore(state => state.back)
  // A console arrives here from a restart.
  const canGoBack = useOOBEStore(state => state.history.length > 0)

  const [name, setName] = useState('')
  const error = validateDeviceName(name)
  const canContinue = isValidDeviceName(name)

  function confirm() {
    if (!canContinue) return
    useSystemStore.getState().nameDeviceAndRestart(
      name,
      useOOBEStore.getState().configuration,
    )
  }

  function skip() {
    if (useSystemStore.getState().assignDefaultDeviceName()) {
      useOOBEStore.getState().next()
    }
  }

  return (
    <OOBELayout
      illustration={
        <OOBEIllustrationHost
          asset={oobeAssets.illustrations.deviceName}
          fallback={<Laptop24Regular />}
        />
      }
      actions={
        <OOBEActionBar
          back={canGoBack ? {
            label: t('actions.back'),
            onClick: () => {
              back()
            },
          } : undefined}
          secondary={{ label: t('deviceName.skip'), onClick: skip }}
          primary={{
            label: t('actions.next'),
            disabled: !canContinue,
            onClick: confirm,
          }}
        />
      }
      utilities={
        <OOBEUtilityBar
          accessibilityLabel={t('utilities.accessibility')}
          volumeLabel={t('utilities.volume')}
        />
      }
    >
      <h1>{t('deviceName.title')}</h1>
      <p>{t('deviceName.description')}</p>

      <div className="wcos-oobe-device-name">
        <input
          autoFocus
          type="text"
          value={name}
          aria-label={t('deviceName.label')}
          placeholder={t('deviceName.label')}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={error !== null}
          aria-describedby={error ? `${errorId} ${rulesId}` : rulesId}
          onChange={event => setName(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') confirm()
          }}
        />

        {error && (
          <p id={errorId} className="wcos-oobe-device-name-error" role="alert">
            {t(`deviceName.errors.${error}`)}
          </p>
        )}

        <ul id={rulesId}>
          <li>{t('deviceName.rules.numbers')}</li>
          <li>{t('deviceName.rules.length')}</li>
          <li>{t('deviceName.rules.characters')}</li>
        </ul>
      </div>
    </OOBELayout>
  )
}
