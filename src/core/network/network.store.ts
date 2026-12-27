
import { create } from 'zustand'

import {
  createVirtualNetworkCatalog,
} from './network.catalog'

import type {
  VirtualNetworkState,
} from './network.types'

/* ========================================
   WCOS Virtual Network Environment
   State Management — V2.0
   ======================================== */

interface VirtualNetworkStore
  extends VirtualNetworkState {

  scanNetworks: () => Promise<boolean>

  selectNetwork: (
    networkId: string,
  ) => boolean

  checkNetworkRequirements: (
    networkId: string,
  ) => Promise<boolean>

  connect: (
    networkId: string,
    demoAuthorized?: boolean,
  ) => Promise<boolean>

  cancelConnection: () => boolean

  disconnect: () => void

  resetNetwork: () => void
}

/* OPERATION DURATIONS */

const SCAN_DURATION = 900
const REQUIREMENTS_DURATION = 1200
const CONNECTION_DURATION = 2200

function delay(
  milliseconds: number,
): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds)
  })
}

/* INITIAL STATE */

function createInitialState():
  VirtualNetworkState {
  return {
    status: 'idle',
    connectionStage: 'idle',
    networks: [],
    selectedNetworkId: null,
    pendingNetworkId: null,
    connection: null,
    error: null,
  }
}

/* NETWORK STORE */

export const useVirtualNetworkStore =
  create<VirtualNetworkStore>()((set, get) => {
    let operationId = 0

    function isOperationPending() {
      const state = get()

      return (
        state.status === 'scanning' ||
        state.status === 'connecting' ||
        state.pendingNetworkId !== null
      )
    }

    function restoreConnectionState() {
      const connected =
        get().connection !== null

      set({
        status: connected
          ? 'connected'
          : 'disconnected',

        connectionStage: connected
          ? 'connected'
          : 'idle',

        pendingNetworkId: null,
        error: null,
      })
    }

    return {
      ...createInitialState(),

      /* NETWORK DISCOVERY */

      scanNetworks: async () => {
        if (isOperationPending()) {
          return false
        }

        const currentOperation = ++operationId

        set({
          status: 'scanning',
          error: null,
        })

        await delay(SCAN_DURATION)

        if (currentOperation !== operationId) {
          return false
        }

        set({
          networks: createVirtualNetworkCatalog(),
        })

        restoreConnectionState()

        return true
      },

      /* NETWORK SELECTION */

      selectNetwork: (networkId) => {
        if (isOperationPending()) {
          return false
        }

        const state = get()

        const network = state.networks.find(
          (entry) => entry.id === networkId,
        )

        if (!network || !network.available) {
          return false
        }

        set({
          selectedNetworkId: networkId,
          error: null,
          status: state.connection
            ? 'connected'
            : 'disconnected',

          connectionStage: state.connection
            ? 'connected'
            : 'idle',
        })

        return true
      },

      /* NETWORK REQUIREMENTS CHECK */

      checkNetworkRequirements: async (
        networkId,
      ) => {
        if (isOperationPending()) {
          return false
        }

        const state = get()

        const network = state.networks.find(
          (entry) => entry.id === networkId,
        )

        if (!network || !network.available) {
          set({
            status: state.connection
              ? 'connected'
              : 'error',

            error: !network
              ? 'network-not-found'
              : 'network-unavailable',
          })

          return false
        }

        if (
          state.connection?.networkId === networkId
        ) {
          return false
        }

        const currentOperation = ++operationId

        set({
          status: 'connecting',
          connectionStage: 'checking-requirements',
          selectedNetworkId: networkId,
          pendingNetworkId: networkId,
          error: null,
        })

        await delay(REQUIREMENTS_DURATION)

        if (currentOperation !== operationId) {
          return false
        }

        if (network.security === 'open') {
          restoreConnectionState()

          return get().connect(networkId)
        }

        set({
          status: get().connection
            ? 'connected'
            : 'disconnected',

          connectionStage: 'awaiting-credentials',
          pendingNetworkId: networkId,
          error: null,
        })

        return true
      },

      /* CONNECTION ESTABLISHMENT */

      connect: async (
        networkId,
        demoAuthorized = false,
      ) => {
        const state = get()

        if (
          state.status === 'scanning' ||
          state.status === 'connecting'
        ) {
          return false
        }

        if (
          state.pendingNetworkId !== null &&
          (
            state.connectionStage !==
              'awaiting-credentials' ||
            state.pendingNetworkId !== networkId
          )
        ) {
          return false
        }

        const network = state.networks.find(
          (entry) => entry.id === networkId,
        )

        if (!network || !network.available) {
          set({
            status: state.connection
              ? 'connected'
              : 'error',

            error: !network
              ? 'network-not-found'
              : 'network-unavailable',
          })

          return false
        }

        if (
          state.connection?.networkId === networkId
        ) {
          set({
            error: null,
          })

          return true
        }

        if (
          network.security !== 'open' &&
          !demoAuthorized
        ) {
          set({
            status: state.connection
              ? 'connected'
              : 'error',

            error: 'authentication-required',
          })

          return false
        }

        const currentOperation = ++operationId

        set({
          status: 'connecting',
          connectionStage: 'establishing-connection',
          selectedNetworkId: networkId,
          pendingNetworkId: networkId,
          error: null,
        })

        await delay(CONNECTION_DURATION)

        if (currentOperation !== operationId) {
          return false
        }

        set({
          status: 'connected',
          connectionStage: 'connected',
          pendingNetworkId: null,

          connection: {
            networkId: network.id,
            interfaceType: network.interfaceType,
            internetAvailable:
              network.internetAvailable,
            connectedAt: Date.now(),
          },

          error: null,
        })

        return true
      },

      /* CONNECTION CANCELLATION */

      cancelConnection: () => {
        const state = get()

        const cancellable =
          state.connectionStage ===
            'checking-requirements' ||
          state.connectionStage ===
            'awaiting-credentials' ||
          state.connectionStage ===
            'establishing-connection'

        if (!cancellable) {
          return false
        }

        operationId += 1

        restoreConnectionState()

        return true
      },

      /* DISCONNECTION */

      disconnect: () => {
        operationId += 1

        set({
          status: 'disconnected',
          connectionStage: 'idle',
          pendingNetworkId: null,
          connection: null,
          error: null,
        })
      },

      /* ENVIRONMENT RESET */

      resetNetwork: () => {
        operationId += 1

        set(createInitialState())
      },
    }
  })
