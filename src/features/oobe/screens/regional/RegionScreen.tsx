
import { Globe24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import {
  regionalFormatCatalog,
} from '../../../../core/regional/regional.catalog'

import type {
  RegionalFormat,
} from '../../../../core/regional'

import { useOOBEStore } from '../../core/oobe.store'

import { OOBELayout } from '../../components/OOBELayout'
import { OOBESelectionList } from '../../components/OOBESelectionList'
import { OOBEIllustrationHost } from '../../components/OOBEIllustrationHost'
import { OOBEActionBar } from '../../components/OOBEActionBar'
import { OOBEUtilityBar } from '../../components/OOBEUtilityBar'
import { oobeAssets } from '../../../../assets/oobe/oobe.assets'

export function RegionScreen() {
  const { t, i18n } = useTranslation('oobe')

  const region = useOOBEStore(
    (state) => state.configuration.regionalFormat,
  )

  const selectRegion = useOOBEStore(
    (state) => state.selectRegion,
  )

  const next = useOOBEStore(
    (state) => state.next,
  )

  const locale = i18n.resolvedLanguage || 'en'

  const displayNames = new Intl.DisplayNames(
    [locale],
    { type: 'region' },
  )

  const options = regionalFormatCatalog
    .map((entry) => ({
      value: entry.id,
      label:
        displayNames.of(entry.regionCode) ||
        entry.regionCode,
    }))
    .sort((a, b) =>
      a.label.localeCompare(b.label, locale),
    )

  return (
    <OOBELayout
      illustration={
        <OOBEIllustrationHost
  asset={oobeAssets.illustrations.region}
  fallback={<Globe24Regular />}
/>
      }
      actions={
        <OOBEActionBar
          primary={{
            label: t('actions.yes'),
            onClick: () => {
              next()
            },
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
      <h1>{t('region.title')}</h1>

      <OOBESelectionList<RegionalFormat>
        label={t('region.title')}
        options={options}
        value={region}
        onChange={selectRegion}
      />
    </OOBELayout>
  )
}
