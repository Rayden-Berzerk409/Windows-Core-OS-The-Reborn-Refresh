
import { useTranslation } from 'react-i18next'

import {
  useRegionalCatalog,
} from '../../../../core/regional'

import {
  regionalFormatCatalog,
} from '../../../../core/regional/regional.catalog'

import { useSystemStore } from '../../../../core/state/system.store'
import { useOOBEStore } from '../../core/oobe.store'

import { OOBELayout } from '../../components/OOBELayout'
import { OOBEActionBar } from '../../components/OOBEActionBar'

export function RegionalCompleteScreen() {
  const { t, i18n } = useTranslation('oobe')

  const configuration = useOOBEStore(
    (state) => state.configuration,
  )

  const { keyboardLayoutOptions } =
    useRegionalCatalog()

  const back = useOOBEStore(
    (state) => state.back,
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
          back={{
            label: t('actions.back'),
            onClick: () => {
              back()
            },
          }}
          primary={{
            label: t('actions.reset'),
            onClick: reset,
          }}
        />
      }
    >
      <h1>{t('regionalComplete.title')}</h1>

      <p>{t('regionalComplete.description')}</p>

      <dl className="wcos-oobe-regional-summary">
        <dt>{t('regionalComplete.region')}</dt>
        <dd>{regionName}</dd>

        <dt>{t('regionalComplete.keyboard')}</dt>
        <dd>{keyboardName || configuration.keyboardLayout}</dd>

        <dt>{t('regionalComplete.additional')}</dt>
        <dd>
          {additionalNames.length > 0
            ? additionalNames.join(', ')
            : t('regionalComplete.none')}
        </dd>
      </dl>
    </OOBELayout>
  )
}
