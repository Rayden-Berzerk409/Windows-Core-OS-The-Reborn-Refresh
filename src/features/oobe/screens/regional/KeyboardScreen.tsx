
import { Keyboard24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import {
  useRegionalCatalog,
} from '../../../../core/regional'

import type {
  KeyboardLayout,
} from '../../../../core/regional'

import { useOOBEStore } from '../../core/oobe.store'

import { OOBELayout } from '../../components/OOBELayout'
import { OOBESelectionList } from '../../components/OOBESelectionList'
import { OOBEIllustrationHost } from '../../components/OOBEIllustrationHost'
import { OOBEActionBar } from '../../components/OOBEActionBar'
import { OOBEUtilityBar } from '../../components/OOBEUtilityBar'
import { oobeAssets } from '../../../../assets/oobe/oobe.assets'

export function KeyboardScreen() {
  const { t } = useTranslation('oobe')

  const { keyboardLayoutOptions } =
    useRegionalCatalog()

  const keyboard = useOOBEStore(
    (state) => state.configuration.keyboardLayout,
  )

  const selectKeyboard = useOOBEStore(
    (state) => state.selectKeyboard,
  )

  const next = useOOBEStore(
    (state) => state.next,
  )

  const back = useOOBEStore(
    (state) => state.back,
  )

  return (
    <OOBELayout
      illustration={
        <OOBEIllustrationHost
  asset={oobeAssets.illustrations.keyboard}
  fallback={<Keyboard24Regular />}
/>
      }
      actions={
        <OOBEActionBar
          back={{
            label: t('actions.back'),
            onClick: () => {
              back()
            },
          }}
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
      <h1>{t('keyboard.title')}</h1>

      <OOBESelectionList<KeyboardLayout>
        label={t('keyboard.title')}
        options={keyboardLayoutOptions}
        value={keyboard}
        onChange={selectKeyboard}
      />
    </OOBELayout>
  )
}
