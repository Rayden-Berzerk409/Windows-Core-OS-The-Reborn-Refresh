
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
import { SetupErrorScreen, useSetupErrorPresentation } from './screens/SetupErrorScreen'
import { getSetupErrorMetadata } from '../../core/setup-errors'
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
  const setupError = useSystemStore(state => state.setupError)
  const setupInstallation = useSystemStore(state => state.setupInstallation)
  const selectInstallationType = useSystemStore(state => state.selectInstallationType)
  const selectSetupShell = useSystemStore(state => state.selectSetupShell)

  const [requestedScreen, setPreviewScreen] =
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

  const errorId = setupError.status === 'active' ? setupError.errorId : null
  const errorPresentation = useSetupErrorPresentation(errorId)

  // Resolve invalid navigation before rendering, not after a stale screen paints.
  let previewScreen: PreviewScreen = requestedScreen
  if (requestedScreen === 'installation-type' || requestedScreen === 'setup-error' || requestedScreen === 'partition') {
    if (!canSelectInstallation) {
      previewScreen = canConfirm ? 'edition' : 'productKey'
    } else if (requestedScreen === 'partition' && setupInstallation.confirmedType !== 'custom') {
      previewScreen = 'installation-type'
    } else if (requestedScreen === 'setup-error' &&
      (errorId === null || setupInstallation.selectedType !== 'upgrade' || setupInstallation.confirmedType !== null)) {
      previewScreen = 'installation-type'
    }
  }

  useEffect(() => {
    if (requestedScreen !== previewScreen) {
      setPreviewScreen(previewScreen)
    }
  }, [requestedScreen, previewScreen])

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
      title: errorPresentation?.title ?? '',
      subtitle: errorPresentation?.subtitle ?? '',
      description: errorPresentation?.description ?? '',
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

  function handleErrorRecovery() {
    const state = useSystemStore.getState()
    if (state.setupError.status !== 'active') return

    const { recovery, recoverable } = getSetupErrorMetadata(state.setupError.errorId)
    if (!recoverable || recovery.action !== 'back' || recovery.destination !== 'installation-type') return

    state.clearInstallationTypeConfirmation()
    setPreviewScreen(recovery.destination)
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
        handleErrorRecovery()
        break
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
        previewScreen === 'setup-error' ? undefined : previewScreen === 'language' ? (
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
        previewScreen === 'setup-error' && errorPresentation ? (
          <SetupNavigationButton variant="primary" onClick={handleErrorRecovery}>
            {errorPresentation.recoveryLabel}
          </SetupNavigationButton>
        ) : (
        <SetupNavigationButton
          variant="primary"
          onClick={handleNext}
          disabled={isValidating || (previewScreen === 'edition' && !canConfirm) ||
            (previewScreen === 'installation-type' && (!canSelectInstallation || setupInstallation.selectedType === null)) ||
            previewScreen === 'partition'}
        >
          {previewScreen === 'language'
            ? t('common:actions.install')
            : t('common:actions.next')}
        </SetupNavigationButton>
        )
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
      ) : previewScreen === 'setup-error' && errorId !== null ? (
        <SetupErrorScreen errorId={errorId} />
      ) : (
        <div role="status">
          {t('setup:installationType.options.custom.description')}
        </div>
      )}

    </SetupFramework>
  )
}
