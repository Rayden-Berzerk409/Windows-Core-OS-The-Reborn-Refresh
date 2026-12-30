
import {
  useCallback,
  useState,
} from 'react'

import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../core/state/system.store'
import { handoverCompletedOOBE } from './core/oobe-handover'

import { useOOBEStore } from './core/oobe.store'
import type { OOBEScreenId } from './core/oobe.types'

import {
  FirstExperienceCinematic,
} from './components/FirstExperienceCinematic'

import { OOBEScreenTransition } from './components/OOBEScreenTransition'
import { OOBELayout } from './components/OOBELayout'
import { OOBEActionBar } from './components/OOBEActionBar'

import {
  OOBECommandPromptHost,
} from './components/command-prompt/OOBECommandPromptHost'

import {
  useOOBEKeyboardShortcuts,
} from './hooks/useOOBEKeyboardShortcuts'

import {
  RegionScreen,
} from './screens/regional/RegionScreen'

import {
  KeyboardScreen,
} from './screens/regional/KeyboardScreen'

import {
  AdditionalKeyboardScreen,
} from './screens/regional/AdditionalKeyboardScreen'

import {
  NetworkConnectionScreen,
} from './screens/connectivity/NetworkConnectionScreen'

import {
  UpdateDiscoveryScreen,
} from './screens/device/UpdateDiscoveryScreen'

import {
  DeviceNameScreen,
} from './screens/device/DeviceNameScreen'

import { UsageTypeScreen } from './screens/account/UsageTypeScreen'
import { AccountEmailScreen } from './screens/account/AccountEmailScreen'
import { AccountPasswordScreen } from './screens/account/AccountPasswordScreen'
import { LocalAccountScreen } from './screens/account/LocalAccountScreen'
import { LocalPasswordScreen } from './screens/account/LocalPasswordScreen'
import { PinIntroScreen, PinSetupScreen } from './screens/account/PinScreen'
import { PrivacyScreen } from './screens/account/PrivacyScreen'

import {
  AccountBenefitsScreen,
} from './screens/services/AccountBenefitsScreen'

import {
  RestoreConfirmScreen,
  RestoreDeviceScreen,
  RestoreWelcomeScreen,
} from './screens/services/RestoreScreens'

import {
  ConsoleReadyScreen,
  ConsoleSettingsScreen,
  ConsoleUpdateScreen,
  ControllerScreen,
  ControllerUpdateScreen,
  XboxAppScreen,
} from './screens/console/ConsoleScreens'

import {
  DeviceRoleScreen,
  DiagnosticsScreen,
  PortalAccessScreen,
} from './screens/kiosk/KioskScreens'

import {
  EyeCalibrationScreen,
  GesturesScreen,
  HeadsetFitScreen,
  SpaceScanScreen,
} from './screens/oasis/OasisScreens'

import { PadHost } from '../gamepad/PadHost'

import { OptionalStepsScreen } from './screens/services/OptionalStepsScreen'
import { PersonalizationScreen } from './screens/services/PersonalizationScreen'
import { PhoneLinkScreen } from './screens/services/PhoneLinkScreen'

import {
  EdgeDataScreen,
  GamePassScreen,
  Microsoft365Screen,
  OneDriveScreen,
} from './screens/services/ServiceOfferScreens'

import {
  PostOOBECinematic,
} from './components/post-oobe/PostOOBECinematic'

import {
  executeVirtualCommand,
} from '../../core/commands'

import type {
  VirtualCommandExecutor,
} from '../../core/commands'
import './OOBEExperience.css'

/* ========================================
   WCOS OOBE Experience V1.1
   Contextual Command Prompt Integration
   ======================================== */

type OOBEStage =
  | 'cinematic'
  | 'interactive'
  | 'error'

export function OOBEExperience() {
  const { t } = useTranslation('oobe')

  const [stage, setStage] =
    useState<OOBEStage>(() => {
      if (useOOBEStore.getState().currentScreen === 'checkpoint' &&
          useOOBEStore.getState().status !== 'idle') return 'interactive'

      // The cinematic belongs to the first start only.
      if (useSystemStore.getState().oobeResume === null) {
        return 'cinematic'
      }

      return useOOBEStore.getState().status === 'active'
        ? 'interactive'
        : 'error'
    })

  /* What the window opens over: the last frame of the cinematic, white on
     every shell but Scarlett, or the black of a restart. */
  const [resumed] = useState(() => useSystemStore.getState().oobeResume !== null)

  /* Windows 11 hides the offline path until OOBE\BypassNRO.
     Express mode offers it directly. */
  const offlineAvailable = useSystemStore(
    (state) =>
      state.oobeProvisioningPolicy.bypassNROEnabled ||
      state.preferences.experienceMode === 'express',
  )

  const [
    commandPromptOpen,
    setCommandPromptOpen,
  ] = useState(false)

  const [
    activationRequest,
    setActivationRequest,
  ] = useState(0)

  const currentScreen = useOOBEStore(
    (state) => state.currentScreen,
  )

  /* A console is set up with its controller. */
  const isConsole = useSystemStore(
    (state) => state.setupEdition.installationTarget === 'scarlett',
  )

  const sessionStatus = useOOBEStore(state => state.status)
  const atCheckpoint = stage === 'interactive' && currentScreen === 'checkpoint'
  const completed = atCheckpoint && sessionStatus === 'completed'

  const completePostOOBE = useCallback(() => {
    if (!handoverCompletedOOBE()) setStage('error')
  }, [])

  const activateCommandPrompt =
    useCallback(() => {
      setCommandPromptOpen(true)

      setActivationRequest(
        (current) => current + 1,
      )
    }, [])

  function closeCommandPrompt() {
    setCommandPromptOpen(false)
  }


  /* VIRTUAL COMMAND EXECUTION */

  const executeOOBECommand =
    useCallback<VirtualCommandExecutor>(
      (result) => {
        return executeVirtualCommand(result, {
          enabled: stage === 'interactive' && !atCheckpoint,

          isOOBESessionActive: () => {
            const system =
              useSystemStore.getState()

            const oobe =
              useOOBEStore.getState()

            return (
              system.phase === 'oobe' &&
              oobe.status === 'active'
            )
          },

          activateBypassNRO: () => {
            return useSystemStore
              .getState()
              .activateOOBEBypassNRO()
          },
        })
      },
      [stage, atCheckpoint],
    )


  useOOBEKeyboardShortcuts({
    enabled: stage === 'interactive' && !atCheckpoint,

    onActivateCommandPrompt:
      activateCommandPrompt,
  })

  function completeCinematic() {
    const store = useOOBEStore.getState()

    store.resetSession()

    const initialized =
      store.initializeSession()

    setStage(
      initialized
        ? 'interactive'
        : 'error',
    )
  }

  function resetExperience() {
    closeCommandPrompt()

    useSystemStore.getState().resetSystem()
    useOOBEStore.getState().resetSession()
  }

  /* NETWORK CONTINUATION */

  function continueOnline() {
    // After BypassNRO the policy stays offline by design.
    useSystemStore
      .getState()
      .activateOOBEOnlineProvisioning()

    const oobe = useOOBEStore.getState()
    oobe.setOffline(false)
    oobe.next()
  }

  function continueOffline() {
    const system = useSystemStore.getState()

    if (
      system.oobeProvisioningPolicy.bypassNROEnabled ||
      system.activateOOBEExpressOfflineProvisioning()
    ) {
      // This route has no naming screen; Windows picks the name.
      if (system.deviceName === null) {
        system.assignDefaultDeviceName()
      }

      const oobe = useOOBEStore.getState()
      oobe.setOffline(true)
      oobe.next()
    }
  }

  function renderInteractiveScreen(screen: OOBEScreenId) {
    switch (screen) {
      case 'region':
        return <RegionScreen />

      case 'keyboard':
        return <KeyboardScreen />

      case 'additional-keyboard':
        return <AdditionalKeyboardScreen />

      case 'network':
        return (
          <NetworkConnectionScreen
            onBack={() => {
              useOOBEStore.getState().back()
            }}
            onContinueOnline={continueOnline}
            onContinueOffline={
              offlineAvailable
                ? continueOffline
                : undefined
            }
          />
        )

      case 'xbox-app':
        return <XboxAppScreen />

      case 'controller':
        return <ControllerScreen />

      case 'controller-update':
        return <ControllerUpdateScreen />

      case 'console-ready':
        return <ConsoleReadyScreen />

      case 'updates':
      case 'feature-updates':
      case 'final-updates':
        if (isConsole && screen === 'updates') return <ConsoleUpdateScreen />
        if (isConsole && screen === 'feature-updates') return <ConsoleSettingsScreen />
        return <UpdateDiscoveryScreen key={screen} phase={screen} />

      case 'device-name':
        return <DeviceNameScreen />

      case 'usage-type':
        return <UsageTypeScreen />

      case 'account-benefits':
        return <AccountBenefitsScreen />

      case 'account-email':
        return <AccountEmailScreen />

      case 'account-password':
        return <AccountPasswordScreen />

      case 'pin-intro':
        return <PinIntroScreen />

      case 'pin-setup':
        return <PinSetupScreen />

      case 'local-account':
        return <LocalAccountScreen />

      case 'local-password':
        return <LocalPasswordScreen />

      case 'diagnostics':
        return <DiagnosticsScreen />

      case 'privacy':
        return <PrivacyScreen />

      case 'portal-access':
        return <PortalAccessScreen />

      case 'device-role':
        return <DeviceRoleScreen />

      case 'headset-fit':
        return <HeadsetFitScreen />

      case 'eye-calibration':
        return <EyeCalibrationScreen />

      case 'gestures':
        return <GesturesScreen />

      case 'space-scan':
        return <SpaceScanScreen />

      case 'optional-steps':
        return <OptionalStepsScreen />

      case 'restore-welcome':
        return <RestoreWelcomeScreen />

      case 'restore-device':
        return <RestoreDeviceScreen />

      case 'restore-confirm':
        return <RestoreConfirmScreen />

      case 'personalization':
        return <PersonalizationScreen />

      case 'phone-link':
        return <PhoneLinkScreen />

      case 'onedrive':
        return <OneDriveScreen />

      case 'edge-data':
        return <EdgeDataScreen />

      case 'microsoft-365':
        return <Microsoft365Screen />

      case 'game-pass':
        return <GamePassScreen />

      case 'checkpoint':
        return null // Rendered outside the screen-transition wrapper.
    }
  }

  return (
    <main
      className="wcos-oobe-experience"
      data-shell={isConsole ? 'scarlett' : undefined}
      data-dark={isConsole || resumed || undefined}
      data-stage={completed ? 'post-oobe-complete' : atCheckpoint ? 'post-oobe' : stage}
    >
      {isConsole && stage === 'interactive' && !atCheckpoint && <PadHost />}

      {stage === 'cinematic' ? (
        <FirstExperienceCinematic
          onComplete={completeCinematic}
        />
      ) : stage === 'error' ? (
        <OOBELayout
          variant="centered"
          actions={
            <OOBEActionBar
              primary={{
                label: t('actions.reset'),
                onClick: resetExperience,
              }}
            />
          }
        >
          <h1>{t('errors.initialization')}</h1>
        </OOBELayout>
      ) : completed ? null : atCheckpoint ? (
        <PostOOBECinematic onComplete={completePostOOBE} />
      ) : (
        <OOBEScreenTransition
          screen={currentScreen}
          renderScreen={renderInteractiveScreen}
        />
      )}

      {stage === 'interactive' && !atCheckpoint &&
        commandPromptOpen && (
          
          <OOBECommandPromptHost
            onClose={closeCommandPrompt}

            activationRequest={
              activationRequest
            }

            onExecuteCommand={
              executeOOBECommand
            }
          />
        )}
    </main>
  )
}
