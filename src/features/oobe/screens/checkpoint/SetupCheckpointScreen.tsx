
/* Temporary end of the OOBE until the welcome cinematic exists. */

import { useTranslation } from 'react-i18next'

import {
  useRegionalCatalog,
} from '../../../../core/regional'

import {
  regionalFormatCatalog,
} from '../../../../core/regional/regional.catalog'

import { useSystemStore } from '../../../../core/state/system.store'
import { useOOBEStore } from '../../core/oobe.store'

import { useBackups } from '../services/simulated-backups'

import { OOBELayout } from '../../components/OOBELayout'
import { OOBEActionBar } from '../../components/OOBEActionBar'

export function SetupCheckpointScreen() {
  const backups = useBackups()
  const { t, i18n } = useTranslation('oobe')

  const configuration = useOOBEStore(
    (state) => state.configuration,
  )

  const { keyboardLayoutOptions } =
    useRegionalCatalog()

  const back = useOOBEStore(
    (state) => state.back,
  )

  const canGoBack = useOOBEStore(
    (state) => state.history.length > 0,
  )

  const account = useSystemStore(
    (state) => state.userAccount,
  )

  const backup = useOOBEStore(
    (state) => state.services.backup,
  )

  const deviceName = useSystemStore(
    (state) => state.deviceName,
  )

  const offline = useOOBEStore(
    (state) => state.offline,
  )

  const displayNames = new Intl.DisplayNames(
    [i18n.resolvedLanguage || 'en'],
    { type: 'region' },
  )

  const regionEntry = regionalFormatCatalog.find(
    (entry) => entry.id === configuration.regionalFormat,
  )

  const regionName = regionEntry
    ? displayNames.of(regionEntry.regionCode)
    : configuration.regionalFormat

  const keyboardName = keyboardLayoutOptions.find(
    (option) =>
      option.value === configuration.keyboardLayout,
  )?.label

  const additionalNames =
    configuration.additionalKeyboardLayouts.map(
      (layout) =>
        keyboardLayoutOptions.find(
          (option) => option.value === layout,
        )?.label || layout,
    )

  function reset() {
    useSystemStore.getState().resetSystem()
    useOOBEStore.getState().resetSession()
  }

  return (
    <OOBELayout
      variant="centered"
      actions={
        <OOBEActionBar
          back={canGoBack ? {
            label: t('actions.back'),
            onClick: () => {
              back()
            },
          } : undefined}
          primary={{
            label: t('actions.reset'),
            onClick: reset,
          }}
        />
      }
    >
      <h1>{t('checkpoint.title')}</h1>

      <p>{t('checkpoint.description')}</p>

      <dl className="wcos-oobe-regional-summary">
        <dt>{t('checkpoint.region')}</dt>
        <dd>{regionName}</dd>

        <dt>{t('checkpoint.keyboard')}</dt>
        <dd>{keyboardName || configuration.keyboardLayout}</dd>

        <dt>{t('checkpoint.additional')}</dt>
        <dd>
          {additionalNames.length > 0
            ? additionalNames.join(', ')
            : t('checkpoint.none')}
        </dd>

        <dt>{t('checkpoint.connection')}</dt>
        <dd>
          {t(offline
            ? 'checkpoint.offline'
            : 'checkpoint.online')}
        </dd>

        <dt>{t('checkpoint.deviceName')}</dt>
        <dd>{deviceName}</dd>

        {account && (
          <>
            <dt>{t('checkpoint.account')}</dt>
            <dd>
              {account.displayName}
              {' · '}
              {account.kind === 'local'
                ? t('checkpoint.localAccount')
                : account.email}
            </dd>
          </>
        )}

        {account?.kind === 'microsoft' && (
          <>
            <dt>{t('checkpoint.restored')}</dt>
            <dd>
              {backup === null
                ? t('checkpoint.newDevice')
                : backups[backup].name}
            </dd>
          </>
        )}
      </dl>
    </OOBELayout>
  )
}
