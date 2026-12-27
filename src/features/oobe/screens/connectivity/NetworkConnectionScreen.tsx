
import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Wifi2Regular,
  Eye20Regular,
  EyeOff20Regular,
} from '@fluentui/react-icons'

import { useVirtualNetworkStore } from '../../../../core/network'

import {
  getVirtualNetworkCredential,
  validateVirtualNetworkCredential,
} from '../../../../core/credentials'

import { oobeAssets } from '../../../../assets/oobe/oobe.assets'

import { OOBELayout } from '../../components/OOBELayout'
import { OOBEIllustrationHost } from '../../components/OOBEIllustrationHost'
import { OOBEActionBar } from '../../components/OOBEActionBar'
import { OOBEUtilityBar } from '../../components/OOBEUtilityBar'
import { OOBEProgressRing } from '../../components/OOBEProgressRing'
import { OOBEProgressBar } from '../../components/OOBEProgressBar'

import { NetworkSelectionList } from './NetworkSelectionList'

import './network-connection.css'

/* ========================================
   WCOS OOBE — Network Connection
   Contextual Network Interaction V3.2
   ======================================== */

interface NetworkConnectionScreenProps {
  onBack: () => void
  onContinueOnline: () => void
  /* Omitted when Windows would not offer an offline path. */
  onContinueOffline?: () => void
}

export function NetworkConnectionScreen({
  onBack,
  onContinueOnline,
  onContinueOffline,
}: NetworkConnectionScreenProps) {
  const { t } = useTranslation('oobe')

  const passwordId = useId()
  const noticeId = useId()
  const authenticationErrorId = useId()

  /* NETWORK ENGINE STATE */

  const status = useVirtualNetworkStore(
    (state) => state.status,
  )

  const connectionStage = useVirtualNetworkStore(
    (state) => state.connectionStage,
  )

  const pendingNetworkId = useVirtualNetworkStore(
    (state) => state.pendingNetworkId,
  )

  const networks = useVirtualNetworkStore(
    (state) => state.networks,
  )

  const selectedNetworkId = useVirtualNetworkStore(
    (state) => state.selectedNetworkId,
  )

  const connection = useVirtualNetworkStore(
    (state) => state.connection,
  )

  const error = useVirtualNetworkStore(
    (state) => state.error,
  )

  /* NETWORK ENGINE ACTIONS */

  const scanNetworks = useVirtualNetworkStore(
    (state) => state.scanNetworks,
  )

  const selectNetwork = useVirtualNetworkStore(
    (state) => state.selectNetwork,
  )

  const checkNetworkRequirements =
    useVirtualNetworkStore(
      (state) => state.checkNetworkRequirements,
    )

  const connect = useVirtualNetworkStore(
    (state) => state.connect,
  )

  const cancelConnection = useVirtualNetworkStore(
    (state) => state.cancelConnection,
  )

  const disconnect = useVirtualNetworkStore(
    (state) => state.disconnect,
  )

  /* LOCAL CREDENTIAL STATE */

  const [password, setPassword] = useState('')

  const [passwordVisible, setPasswordVisible] =
    useState(false)

  const [authenticationError, setAuthenticationError] =
    useState(false)

  /* INITIAL NETWORK DISCOVERY */

  useEffect(() => {
    if (
      useVirtualNetworkStore.getState().status === 'idle'
    ) {
      void scanNetworks()
    }
  }, [scanNetworks])

  /* LIFECYCLE DERIVATIONS */

  const selectedNetwork = networks.find(
    (network) => network.id === selectedNetworkId,
  )

  const busy =
    status === 'scanning' ||
    status === 'connecting'

  const interactionLocked =
    busy || pendingNetworkId !== null

  const selectedConnected =
    connection !== null &&
    connection.networkId === selectedNetworkId

  const internetAvailable =
    connection?.internetAvailable === true

  const authenticationOpen =
    connectionStage === 'awaiting-credentials' &&
    pendingNetworkId !== null &&
    pendingNetworkId === selectedNetworkId

  const authorizationRequired =
    selectedNetwork !== undefined &&
    selectedNetwork.security !== 'open' &&
    !selectedConnected

  const demonstrationCredential =
    authenticationOpen &&
    authorizationRequired &&
    selectedNetwork
      ? getVirtualNetworkCredential(selectedNetwork.id)
      : undefined

  const canConnect =
    authenticationOpen &&
    !busy &&
    selectedNetwork?.available === true &&
    authorizationRequired &&
    password.length > 0

  const canContinueOnline =
    internetAvailable && !interactionLocked

  /* CREDENTIAL MANAGEMENT */

  function clearCredentialInput() {
    setPassword('')
    setPasswordVisible(false)
  }

  function resetAuthentication() {
    clearCredentialInput()
    setAuthenticationError(false)
  }

  /* NETWORK SELECTION */

  function handleSelect(networkId: string) {
    if (
      interactionLocked ||
      networkId === selectedNetworkId
    ) {
      return
    }

    if (selectNetwork(networkId)) {
      resetAuthentication()
    }
  }

  /* DEMONSTRATION CREDENTIAL */

  function handleUseDemoCredential() {
    if (
      !demonstrationCredential ||
      !authenticationOpen ||
      busy
    ) {
      return
    }

    setPassword(
      demonstrationCredential.demonstrationPassword,
    )

    setAuthenticationError(false)
    setPasswordVisible(false)
  }

  /* REQUIREMENTS CHECK */

  function handleConnectRequest() {
    if (
      !selectedNetwork ||
      interactionLocked ||
      selectedConnected
    ) {
      return
    }

    resetAuthentication()

    void checkNetworkRequirements(
      selectedNetwork.id,
    )
  }

  /* VICF AUTHORIZATION */

  async function handleConnect() {
    if (!selectedNetwork || !canConnect) {
      return
    }

    const currentState =
      useVirtualNetworkStore.getState()

    if (
      currentState.connectionStage !==
        'awaiting-credentials' ||
      currentState.pendingNetworkId !==
        selectedNetwork.id
    ) {
      resetAuthentication()
      return
    }

    const validation =
      validateVirtualNetworkCredential(
        selectedNetwork.id,
        password,
      )

    clearCredentialInput()

    if (!validation.valid) {
      setAuthenticationError(true)
      return
    }

    resetAuthentication()

    await connect(
      selectedNetwork.id,
      true,
    )
  }

  /* OPERATION CANCELLATION */

  function handleCancelConnection() {
    resetAuthentication()
    cancelConnection()
  }

  /* DISCONNECTION */

  function handleDisconnect() {
    if (interactionLocked) {
      return
    }

    resetAuthentication()
    disconnect()
  }

  /* NETWORK REFRESH */

  function handleRefresh() {
    if (interactionLocked) {
      return
    }

    resetAuthentication()
    void scanNetworks()
  }

  /* NAVIGATION GUARD */

  function isNavigationLocked() {
    const state =
      useVirtualNetworkStore.getState()

    return (
      state.status === 'scanning' ||
      state.status === 'connecting' ||
      state.pendingNetworkId !== null
    )
  }

  /* OOBE NAVIGATION */

  function handleBack() {
    if (isNavigationLocked()) {
      return
    }

    resetAuthentication()
    onBack()
  }

  function handleContinueOnline() {
    const state =
      useVirtualNetworkStore.getState()

    if (
      !isNavigationLocked() &&
      state.status === 'connected' &&
      state.connection?.internetAvailable
    ) {
      resetAuthentication()
      onContinueOnline()
    }
  }

  function handleContinueOffline() {
    if (isNavigationLocked()) {
      return
    }

    resetAuthentication()
    onContinueOffline?.()
  }

  /* AUTHENTICATION PRESENTATION */

  function renderAuthentication() {
    return (
      <div className="wcos-oobe-network-authorization">
        <label htmlFor={passwordId}>
          {t('network.authentication.passwordLabel')}
        </label>

        <div
          className="wcos-oobe-network-password-field"
          data-invalid={authenticationError}
        >
          <input
            id={passwordId}
            type={passwordVisible ? 'text' : 'password'}
            value={password}
            placeholder={t(
              'network.authentication.placeholder',
            )}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={128}
            aria-invalid={authenticationError}
            aria-describedby={
              authenticationError
                ? `${noticeId} ${authenticationErrorId}`
                : noticeId
            }
            onChange={(event) => {
              setPassword(event.target.value)
              setAuthenticationError(false)
            }}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                canConnect
              ) {
                event.preventDefault()
                void handleConnect()
              }

              if (event.key === 'Escape') {
                event.preventDefault()
                handleCancelConnection()
              }
            }}
          />

          <button
            type="button"
            className="wcos-oobe-network-password-toggle"
            aria-label={t(
              passwordVisible
                ? 'network.authentication.hidePassword'
                : 'network.authentication.showPassword',
            )}
            aria-controls={passwordId}
            onClick={() => {
              setPasswordVisible(
                (visible) => !visible,
              )
            }}
          >
            {passwordVisible
              ? <EyeOff20Regular aria-hidden="true" />
              : <Eye20Regular aria-hidden="true" />}
          </button>
        </div>

        {demonstrationCredential && (
          <button
            type="button"
            className="wcos-oobe-network-demo-key"
            onClick={handleUseDemoCredential}
          >
            {t(
              'network.authentication.useDemoCredential',
            )}
          </button>
        )}

        <p id={noticeId}>
          {t('network.authentication.notice')}
        </p>

        {authenticationError && (
          <p
            id={authenticationErrorId}
            className="wcos-oobe-network-error"
            role="alert"
          >
            {t('network.errors.authentication-failed')}
          </p>
        )}

        <div className="wcos-oobe-network-actions">
          <button
            type="button"
            className="wcos-oobe-button"
            data-appearance="primary"
            disabled={!canConnect}
            onClick={() => {
              void handleConnect()
            }}
          >
            {t('actions.next')}
          </button>

          <button
            type="button"
            className="wcos-oobe-button"
            data-appearance="secondary"
            onClick={handleCancelConnection}
          >
            {t('actions.cancel')}
          </button>
        </div>
      </div>
    )
  }

  /* LIFECYCLE PROGRESS PRESENTATION */

  function renderConnectionProgress(
    label: string,
    duration: number,
  ) {
    return (
      <div className="wcos-oobe-network-lifecycle">
        <OOBEProgressBar
          label={label}
          duration={duration}
        />

        <span
          className="wcos-oobe-network-lifecycle-label"
          role="status"
        >
          {label}
        </span>

        <div className="wcos-oobe-network-actions">
          <button
            type="button"
            className="wcos-oobe-button"
            data-appearance="secondary"
            onClick={handleCancelConnection}
          >
            {t('actions.cancel')}
          </button>
        </div>
      </div>
    )
  }

  /* CONTEXTUAL NETWORK PRESENTATION */

  function renderSelectedNetworkDetails() {
    if (
      pendingNetworkId !== null &&
      pendingNetworkId === selectedNetworkId
    ) {
      if (
        connectionStage === 'checking-requirements'
      ) {
        return renderConnectionProgress(
          t('network.checkingRequirements'),
          1.6,
        )
      }

      if (
        connectionStage === 'establishing-connection'
      ) {
        return renderConnectionProgress(
          t('network.connecting'),
          1.4,
        )
      }

      if (authenticationOpen) {
        return renderAuthentication()
      }
    }

    if (selectedConnected) {
      return (
        <div className="wcos-oobe-network-connected">
          <p role="status">
            {internetAvailable
              ? t('network.internetAvailable')
              : t('network.localConnection')}
          </p>

          <div className="wcos-oobe-network-actions">
            <button
              type="button"
              className="wcos-oobe-button"
              data-appearance="secondary"
              disabled={interactionLocked}
              onClick={handleDisconnect}
            >
              {t('network.disconnect')}
            </button>
          </div>
        </div>
      )
    }

    return (
      <>
        {error && (
          <p
            className="wcos-oobe-network-error"
            role="alert"
          >
            {t(`network.errors.${error}`)}
          </p>
        )}

        <div className="wcos-oobe-network-actions">
          <button
            type="button"
            className="wcos-oobe-button"
            data-appearance="primary"
            disabled={interactionLocked}
            onClick={handleConnectRequest}
          >
            {t('network.connect')}
          </button>
        </div>
      </>
    )
  }

  /* OOBE SCREEN */

  return (
    <OOBELayout
      busy={status === 'scanning'}
      illustration={
        <OOBEIllustrationHost
          asset={oobeAssets.illustrations.network}
          fallback={<Wifi2Regular />}
        />
      }
      actions={
        <OOBEActionBar
          back={{
            label: t('actions.back'),
            disabled: interactionLocked,
            onClick: handleBack,
          }}
          secondary={onContinueOffline && {
            label: t('network.noInternet'),
            disabled: interactionLocked,
            onClick: handleContinueOffline,
          }}
          primary={{
            label: t('actions.next'),
            disabled: !canContinueOnline,
            onClick: handleContinueOnline,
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
      <div className="wcos-oobe-network-page">
        <header className="wcos-oobe-network-heading">
          <h1>{t('network.title')}</h1>
          <p>{t('network.description')}</p>
        </header>

        <div className="wcos-oobe-network-content">
          {status === 'idle' ||
          status === 'scanning' ? (
            <div
              className="wcos-oobe-network-progress"
              role="status"
            >
              <OOBEProgressRing
                size={32}
                label={t('network.scanning')}
              />

              <span>{t('network.scanning')}</span>
            </div>
          ) : (
            <>
              <NetworkSelectionList
                networks={networks}
                selectedNetworkId={selectedNetworkId}
                connection={connection}
                disabled={interactionLocked}
                onSelect={handleSelect}
                renderDetails={renderSelectedNetworkDetails}
              />

              {!interactionLocked && (
                <button
                  type="button"
                  className="wcos-oobe-network-refresh"
                  onClick={handleRefresh}
                >
                  {t('network.refresh')}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </OOBELayout>
  )
}
