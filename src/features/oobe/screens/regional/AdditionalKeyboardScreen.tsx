
import { useState } from 'react'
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

export function AdditionalKeyboardScreen() {
  const { t } = useTranslation('oobe')

  const { keyboardLayoutOptions } =
    useRegionalCatalog()

  const configuration = useOOBEStore(
    (state) => state.configuration,
  )

  const addKeyboard = useOOBEStore(
    (state) => state.addKeyboard,
  )

  const next = useOOBEStore(
    (state) => state.next,
  )

  const back = useOOBEStore(
    (state) => state.back,
  )

  const [selecting, setSelecting] = useState(false)

  const [candidate, setCandidate] =
    useState<KeyboardLayout | null>(null)

  const options = keyboardLayoutOptions.filter(
    (option) =>
      option.value !== configuration.keyboardLayout &&
      !configuration.additionalKeyboardLayouts.includes(
        option.value,
      ),
  )

  function confirmLayout() {
    if (!candidate) return

    addKeyboard(candidate)
    next()
  }

  function cancelSelection() {
    setSelecting(false)
    setCandidate(null)
  }

  return (
    <OOBELayout
      illustration={
        <OOBEIllustrationHost
  asset={oobeAssets.illustrations.additionalKeyboard}
  fallback={<Keyboard24Regular />}
/>
      }
      actions={
        selecting ? (
          <OOBEActionBar
            back={{
              label: t('actions.back'),
              onClick: cancelSelection,
            }}
            primary={{
              label: t('actions.next'),
              disabled: !candidate,
              onClick: confirmLayout,
            }}
          />
        ) : (
          <OOBEActionBar
            back={{
              label: t('actions.back'),
              onClick: () => {
                back()
              },
            }}
            secondary={{
              label: t('actions.skip'),
              onClick: () => {
                next()
              },
            }}
            primary={{
              label: t('actions.add'),
              disabled: options.length === 0,
              onClick: () => {
                setSelecting(true)
              },
            }}
          />
        )
      }
      utilities={
        <OOBEUtilityBar
          accessibilityLabel={t('utilities.accessibility')}
          volumeLabel={t('utilities.volume')}
        />
      }
    >
      {selecting ? (
        <>
          <h1>
            {t('additionalKeyboard.selectionTitle')}
          </h1>

          <OOBESelectionList<KeyboardLayout>
            label={t('additionalKeyboard.selectionTitle')}
            options={options}
            value={candidate}
            onChange={setCandidate}
          />
        </>
      ) : (
        <>
          <h1>
            {t('additionalKeyboard.title')}
          </h1>

          <p>
            {t('additionalKeyboard.description')}
          </p>
        </>
      )}
    </OOBELayout>
  )
}
