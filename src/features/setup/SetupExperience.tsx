
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { SetupInitializationExperience } from '../boot/SetupInitializationExperience'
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

import {useSetupStorageController} from './controllers/storage/useSetupStorageController'
import {PartitionScreen} from './screens/PartitionScreen'
import {PartitionOperationDialogs} from './screens/PartitionScreen/dialogs'
import { InstallationProgressScreen, InstallationRestartNotice } from './screens/InstallationProgressScreen'
import { useInstallationProgress } from './controllers/installation/useInstallationProgress'
import {useSystemEnvironment} from '../../core/services/useSystemEnvironment'
import type {SetupErrorId} from '../../core/setup-errors'

import { validateStorageTopology } from '../../core/storage'
import { resolveSetupNavigation, routeForScreen } from './setup-navigation'
import type { PreviewScreen, SetupNavigationState } from './setup-navigation'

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

  const [navigation, setNavigation] = useState<SetupNavigationState>({
    route: { screen: 'language' },
    reportedIntegrity: null,
  })

  function setPreviewScreen(screen: PreviewScreen) {
    setNavigation(previous => ({ ...previous, route: routeForScreen(screen) }))
  }

  const [initialized, setInitialized] = useState(false)
  const [initializing, setInitializing] = useState(false)
  const quality = useSystemStore(state => state.preferences.graphicsQuality)
  const completeInitialization = useCallback(() => {
    if (useSystemStore.getState().phase !== 'setup') return
    setInitialized(true)
    setInitializing(false)
    setNavigation(previous => ({ ...previous, route: routeForScreen('productKey') }))
  }, [])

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

  const storage = useSystemStore(state => state.setupStorage)
  const regionalFormat = useSystemStore(state => state.preferences.regionalFormat)
  const { reducedMotion } = useSystemEnvironment()
  const topology = storage.status === 'ready' ? storage.topology : null
  const destination = storage.status === 'ready' ? storage.confirmedDestination : null
  const integrityFailed = topology !== null && validateStorageTopology(topology).length > 0
  const installationError = setupError.status === 'active' ? setupError.errorId : null

  const resolved = resolveSetupNavigation(navigation, {
    canConfirm,
    canSelectInstallation,
    selectedType: setupInstallation.selectedType,
    confirmedType: setupInstallation.confirmedType,
    installationError,
    destinationValid: destination !== null && destination.shellId === selectedShell,
    topology,
    integrityFailed,
  })

  // Conditional render-time reconciliation prevents an invalidated route
  // from resurfacing when its prerequisites are restored. The resolver is
  // idempotent and returns the original reference once reconciled.
  if (resolved !== navigation) {
    setNavigation(resolved)
  }

  const previewScreen = resolved.route.screen
  const storageError = resolved.route.screen === 'setup-error' && resolved.route.source === 'storage'
    ? resolved.route.errorId : null
  const errorId = previewScreen === 'setup-error' ? storageError ?? installationError : null
  const errorPresentation = useSetupErrorPresentation(errorId)
  const controller = useSetupStorageController(
    previewScreen === 'partition',
    () => setPreviewScreen('installation-progress'),
    (id: SetupErrorId) => setNavigation(previous => ({
      route: { screen: 'setup-error', source: 'storage', errorId: id },
      reportedIntegrity: id === 'storage-integrity-failed' ? topology : previous.reportedIntegrity,
    })),
  )

  const progress = useInstallationProgress(previewScreen === 'installation-progress', experienceMode)

  useEffect(() => {
    if (previewScreen !== 'installation-progress' || !progress.completed) return
    const mode = progress.totalMs === 9000 ? 'express' : 'authentic'
    const timeout = window.setTimeout(() => {
      const state = useSystemStore.getState()
      if (state.phase === 'setup' && !state.completeSetup(storage, mode)) {
        state.clearStorageDestination()
      }
    }, mode === 'express' ? 1500 : 10000)
    return () => window.clearTimeout(timeout)
  }, [previewScreen, progress.completed, progress.totalMs, storage])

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
      title:t('setup:storage.screen.title'),subtitle:t('setup:storage.screen.subtitle'),description:t('setup:storage.screen.description'),
    },
    'installation-progress': {title:t('setup:installationProgress.title'),subtitle:t('setup:installationProgress.subtitle'),description:''},
  }

  /* SETUP ACTIONS */

  function handleSetupClose() {
    if (previewScreen === 'installation-progress') return
    controller.cancel()
    if (timer.current !== null) cancelValidation()
    console.info('[WCOS Setup] Close requested')
  }

  function handleRecoveryRequest() {
    controller.cancel()
    if (timer.current !== null) cancelValidation()
    useSystemStore.getState().enterRecovery('setup')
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
        if (initialized) setPreviewScreen('productKey')
        else setInitializing(true)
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

      case 'partition': controller.next(); break
      case 'installation-progress':
      case 'setup-error': break
    }
  }

  function handleErrorRecovery() {
    if (storageError) {
      setPreviewScreen('partition')
      return
    }
    const state = useSystemStore.getState()
    if (state.setupError.status !== 'active') return

    const { recovery, recoverable } = getSetupErrorMetadata(state.setupError.errorId)
    if (!recoverable || recovery.action !== 'back' || recovery.destination !== 'installation-type') return

    state.clearInstallationTypeConfirmation()
    setPreviewScreen(recovery.destination)
  }

  function handleBack() {
    if(controller.blocked)return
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
      case 'installation-progress': break
      case 'partition':
        controller.cancel()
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
      initialization={initializing ? (
        <SetupInitializationExperience quality={quality} mode={experienceMode}
          reducedMotion={reducedMotion} onComplete={completeInitialization} embedded />
      ) : undefined}
      returning={initialized}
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
        previewScreen === 'setup-error' || previewScreen === 'installation-progress' ? undefined : previewScreen === 'language' ? (
          <SetupNavigationButton variant="secondary" onClick={() => useSystemStore.getState().resetRegionalPreferences()}>
            {t('setup:language.resetShort', { defaultValue: t('setup:language.reset') })}
          </SetupNavigationButton>
        ) : (
          <SetupNavigationButton
            variant="secondary"
            onClick={handleBack}
            disabled={controller.blocked}
          >
            {t('common:actions.back')}
          </SetupNavigationButton>
        )
      }

      primary={
        previewScreen === 'installation-progress' ? (
          progress.completed ? <InstallationRestartNotice reducedMotion={reducedMotion} /> : null
        ) : previewScreen === 'setup-error' && errorPresentation ? (
          <SetupNavigationButton variant="primary" onClick={handleErrorRecovery}>
            {errorPresentation.recoveryLabel}
          </SetupNavigationButton>
        ) : (
        <SetupNavigationButton
          variant="primary"
          onClick={handleNext}
          disabled={isValidating || (previewScreen === 'edition' && !canConfirm) ||
            (previewScreen === 'installation-type' && (!canSelectInstallation || setupInstallation.selectedType === null)) ||
            (previewScreen === 'partition' && (controller.blocked || !controller.canNext))}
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
        previewScreen==='partition'?<>
          <PartitionScreen topology={controller.topology} selection={controller.selection} regionalFormat={regionalFormat} shellId={selectedShell} pendingOperation={controller.pending} disabled={controller.blocked} reducedMotion={reducedMotion} onSelectionChange={controller.select} onActionRequest={controller.action}/>
          {controller.feedback&&<div role="status">{t('setup:'+controller.feedback)}</div>}
          <PartitionOperationDialogs state={controller.dialog} topology={controller.topology} regionalFormat={regionalFormat} reducedMotion={reducedMotion} onDismiss={controller.cancel} onRequest={controller.request}/>
        </>:previewScreen === 'installation-progress' ? <InstallationProgressScreen progress={progress} reducedMotion={reducedMotion} /> : null
      )}

    </SetupFramework>
  )
}
