
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type {
  SetupShellIdentity,
} from '../../assets/setup.assets'

import { SetupFramework } from './framework'

import SetupNavigationButton from
  './components/SetupNavigation/SetupNavigationButton'

import {
  SetupSelectionList,
} from './components/SetupControls'

import { useSystemStore } from '../../core/state/system.store'
import type { ShellId } from '../../core/types/system.types'
import { getAvailableInstallationShells } from '../../core/licensing'
import { ActivationScreen } from './screens/ActivationScreen'

import { LanguageScreen } from './screens/LanguageScreen'

import { setupEditions } from './data/setup.editions'

type PreviewScreen =
  | 'language'
  | 'productKey'
  | 'edition'

const shellIds: Record<SetupShellIdentity, ShellId> = {
  windows10x: 'windows-10x',
  aruba: 'aruba', scarlett: 'scarlett', oasis: 'oasis', kiosk: 'kiosk',
}

export default function SetupExperience() {
  const { t } = useTranslation([
    'common',
    'setup',
  ])

  /* SETUP STATE */

  const [selectedShell, setSelectedShell] =
    useState<SetupShellIdentity>('windows10x')

  const [previewScreen, setPreviewScreen] =
    useState<PreviewScreen>('language')

  const [productKey, setProductKey] =
    useState('')

  const setupActivation = useSystemStore(state => state.setupActivation)
  const experienceMode = useSystemStore(state => state.preferences.experienceMode)
  const timer = useRef<number | null>(null)
  const isValidating = setupActivation.status === 'validating'
  const license = setupActivation.status === 'accepted' ? setupActivation.license : null
  const availableShells = getAvailableInstallationShells(license)
  const availableEditions = setupEditions.filter(edition =>
    availableShells.includes(shellIds[edition.id]),
  )

  useEffect(() => () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
      useSystemStore.getState().resetSetupActivation()
    }
  }, [])

  function cancelValidation() {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
    useSystemStore.getState().resetSetupActivation()
  }

  /* LOCALIZED SCREEN DETAILS */

  const screenDetails = {
    language: {
      title: t('setup:language.title'),
      subtitle: t('setup:language.subtitle'),
      description: t('setup:language.description'),
    },

    productKey: {
      title: t('setup:activation.title'),
      subtitle: t('setup:activation.subtitle'),
      description: t('setup:activation.description'),
    },

    edition: {
      title: t('setup:edition.title'),
      subtitle: t('setup:edition.subtitle'),
      description: t('setup:edition.description'),
    },
  }

  /* SETUP ACTIONS */

  function handleSetupClose() {
    if (timer.current !== null) cancelValidation()
    console.info('[WCOS Setup] Close requested')
  }

  function handleRecoveryRequest() {
    console.info('[WCOS Setup] Recovery requested')
  }

  /* PRODUCT KEY MANAGEMENT */

  function handleProductKeyNext() {
    if (timer.current !== null) return
    useSystemStore.setState({ setupActivation: { status: 'validating' } })
    timer.current = window.setTimeout(() => {
      timer.current = null
      const result = useSystemStore.getState().validateSetupProductKey(productKey)
      if (!result.valid) return
      const allowed = getAvailableInstallationShells(result.license)
      setSelectedShell(previous => {
        if (allowed.includes(shellIds[previous])) return previous
        return setupEditions.find(edition => allowed.includes(shellIds[edition.id]))?.id ?? 'windows10x'
      })
      setPreviewScreen('edition')
    }, experienceMode === 'express' ? 150 : 1500)
  }

  function handleSkipActivation() {
    if (timer.current !== null) return
    useSystemStore.getState().skipSetupActivation()
    setPreviewScreen('edition')
  }

  /* SETUP NAVIGATION */

  function handleNext() {
    switch (previewScreen) {
      case 'language':
        setPreviewScreen('productKey')
        break

      case 'productKey':
        handleProductKeyNext()
        break

      case 'edition':
        console.info(
          '[WCOS Setup] Selected edition:',
          selectedShell,
        )
        break
    }
  }

  function handleBack() {
    cancelValidation()

    setPreviewScreen(
      previewScreen === 'edition'
        ? 'productKey'
        : 'language',
    )
  }

  /* SETUP EXPERIENCE */

  return (
    <SetupFramework
      shell={selectedShell}
      screenKey={previewScreen}
      {...screenDetails[previewScreen]}
      onClose={handleSetupClose}

      auxiliary={
        previewScreen === 'language' ? (
          <SetupNavigationButton
            variant="link"
            onClick={handleRecoveryRequest}
          >
            {t('common:actions.repair')}
          </SetupNavigationButton>
        ) : previewScreen === 'productKey' ? (
          <SetupNavigationButton
            variant="link"
            onClick={handleSkipActivation}
            disabled={isValidating}
          >
            {t('setup:activation.skip')}
          </SetupNavigationButton>
        ) : undefined
      }

      secondary={
        previewScreen === 'language' ? (
          <SetupNavigationButton variant="secondary" onClick={() => useSystemStore.getState().resetRegionalPreferences()}>
            {t('setup:language.resetShort', { defaultValue: t('setup:language.reset') })}
          </SetupNavigationButton>
        ) : (
          <SetupNavigationButton
            variant="secondary"
            onClick={handleBack}
          >
            {t('common:actions.back')}
          </SetupNavigationButton>
        )
      }

      primary={
        <SetupNavigationButton
          variant="primary"
          onClick={handleNext}
          disabled={isValidating}
        >
          {previewScreen === 'language'
            ? t('common:actions.install')
            : t('common:actions.next')}
        </SetupNavigationButton>
      }
    >

      {/* LANGUAGE & REGIONAL CONFIGURATION */}

      {previewScreen === 'language' ? (
        <LanguageScreen />

      /* WINDOWS ACTIVATION */

      ) : previewScreen === 'productKey' ? (
        <ActivationScreen
          productKey={productKey}
          onProductKeyChange={setProductKey}
        />

      /* EDITION SELECTION */

      ) : (
        <SetupSelectionList
          label={t('setup:edition.available')}
          value={selectedShell}
          onChange={(value) => {
            const edition = availableEditions.find(
              (item) => item.id === value,
            )

            if (edition) {
              setSelectedShell(edition.id)
            }
          }}
          columns={[
            {
              key: 'name',
              label: t('setup:edition.operatingSystem'),
              width: 'minmax(0, 1fr)',
            },
            {
              key: 'architecture',
              label: t('setup:edition.architecture'),
              width: 'auto',
              align: 'right',
            },
          ]}
          items={availableEditions.map((edition) => ({
            id: edition.id,

            cells: {
              name: edition.name,
              architecture: edition.architecture,
            },

            description: t(
              `setup:edition.descriptions.${edition.id}`,
            ),
          }))}
          maxHeight={240}
        />
      )}

    </SetupFramework>
  )
}
