
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { SetupFramework } from './framework'

import SetupNavigationButton from
  './components/SetupNavigation/SetupNavigationButton'

import { useSystemStore } from '../../core/state/system.store'
import { getAvailableInstallationShells } from '../../core/licensing'
import { ActivationScreen } from './screens/ActivationScreen'

import { LanguageScreen } from './screens/LanguageScreen'

import { resolveInstallationRoute } from '../../core/installation'
import { InstallationTypeScreen } from './screens/InstallationTypeScreen'
import { EditionScreen } from './screens/EditionScreen'
import { getSetupShellIdentity } from './data/setup.shell-identity'

type PreviewScreen =
  | 'language'
  | 'productKey'
  | 'edition'
  | 'installation-type'
  | 'setup-error'
  | 'partition'

export default function SetupExperience() {
  const { t } = useTranslation([
    'common',
    'setup',
  ])

  /* SETUP STATE */

  const selectedShell = useSystemStore(state => state.setupEdition.selectedShell)
  const installationTarget = useSystemStore(state => state.setupEdition.installationTarget)
  const setupInstallation = useSystemStore(state => state.setupInstallation)
  const selectInstallationType = useSystemStore(state => state.selectInstallationType)
  const selectSetupShell = useSystemStore(state => state.selectSetupShell)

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
  const canConfirm = (setupActivation.status === 'accepted' ||
    setupActivation.status === 'skipped') && availableShells.includes(selectedShell)


  const canSelectInstallation = canConfirm && installationTarget === selectedShell

  useEffect(() => {
    if (previewScreen === 'installation-type' || previewScreen === 'setup-error' || previewScreen === 'partition') {
      if (!canSelectInstallation) {
        setPreviewScreen(canConfirm ? 'edition' : 'productKey')
      } else if (previewScreen === 'partition' && setupInstallation.confirmedType !== 'custom') {
        setPreviewScreen('installation-type')
      } else if (previewScreen === 'setup-error' && setupInstallation.selectedType !== 'upgrade') {
        setPreviewScreen('installation-type')
      }
    }
  }, [previewScreen, canSelectInstallation, canConfirm, setupInstallation.confirmedType, setupInstallation.selectedType])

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
    'installation-type': {
      title: t('setup:installationType.title'),
      subtitle: t('setup:installationType.subtitle'),
      description: t('setup:installationType.description'),
    },
    'setup-error': {
      title: t('common:status.error'),
      subtitle: '',
      description: '',
    },
    partition: {
      title: t('setup:installationType.options.custom.title'),
      subtitle: '',
      description: '',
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
    useSystemStore.getState().beginSetupActivationValidation()
    timer.current = window.setTimeout(() => {
      timer.current = null
      const result = useSystemStore.getState().validateSetupProductKey(productKey)
      if (!result.valid) return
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
        if (!useSystemStore.getState().confirmInstallationTarget()) return
        setPreviewScreen('installation-type')
        break

      case 'installation-type': {
        const result = useSystemStore.getState().confirmInstallationType()
        setPreviewScreen(resolveInstallationRoute(result))
        break
      }

      case 'setup-error':
      case 'partition':
        break
    }
  }

  function handleBack() {
    const state = useSystemStore.getState()
    switch (previewScreen) {
      case 'productKey':
        cancelValidation()
        setPreviewScreen('language')
        break
      case 'edition':
        cancelValidation()
        setPreviewScreen('productKey')
        break
      case 'installation-type':
        state.clearInstallationTarget()
        setPreviewScreen('edition')
        break
      case 'setup-error':
      case 'partition':
        state.clearInstallationTypeConfirmation()
        setPreviewScreen('installation-type')
        break
      case 'language':
        break
    }
  }

  /* SETUP EXPERIENCE */

  return (
    <SetupFramework
      shell={getSetupShellIdentity(selectedShell)}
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
          disabled={isValidating || (previewScreen === 'edition' && !canConfirm) ||
            (previewScreen === 'installation-type' && (!canSelectInstallation || setupInstallation.selectedType === null)) ||
            previewScreen === 'setup-error' || previewScreen === 'partition'}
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

      ) : previewScreen === 'edition' ? (
        <EditionScreen
          availableShells={availableShells}
          selectedShell={selectedShell}
          onShellChange={(shell) => {
            selectSetupShell(shell)
          }}
        />
      ) : previewScreen === 'installation-type' ? (
        <InstallationTypeScreen
          selectedType={setupInstallation.selectedType}
          disabled={!canSelectInstallation}
          onTypeChange={type => { selectInstallationType(type) }}
        />
      ) : (
        <div role={previewScreen === 'setup-error' ? 'alert' : 'status'}>
          {previewScreen === 'setup-error'
            ? t('setup:installationType.validation.upgrade-unavailable')
            : t('setup:installationType.options.custom.description')}
        </div>
      )}

    </SetupFramework>
  )
}
