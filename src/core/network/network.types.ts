
/* ========================================
   WCOS Virtual Network Environment
   Type Definitions
   ======================================== */

export type NetworkInterfaceType =
  | 'wifi'
  | 'ethernet'

export type NetworkSecurity =
  | 'open'
  | 'wpa2'
  | 'wpa3'

export type NetworkFrequency =
  | '2.4GHz'
  | '5GHz'
  | '6GHz'

export type NetworkSignalStrength =
  | 0
  | 1
  | 2
  | 3
  | 4

export type NetworkConnectionStatus =
  | 'idle'
  | 'scanning'
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error'


export type NetworkConnectionStage =
  | 'idle'
  | 'checking-requirements'
  | 'awaiting-credentials'
  | 'establishing-connection'
  | 'connected'


export type NetworkConnectionError =
  | 'network-not-found'
  | 'network-unavailable'
  | 'authentication-required'
  | 'authentication-failed'

export interface VirtualNetwork {
  id: string
  name: string
  interfaceType: NetworkInterfaceType
  security: NetworkSecurity
  signalStrength: NetworkSignalStrength
  frequency?: NetworkFrequency
  available: boolean
  internetAvailable: boolean
}

export interface VirtualNetworkConnection {
  networkId: string
  interfaceType: NetworkInterfaceType
  internetAvailable: boolean
  connectedAt: number
}


export interface VirtualNetworkState {
  status: NetworkConnectionStatus
  connectionStage: NetworkConnectionStage
  networks: VirtualNetwork[]
  selectedNetworkId: string | null
  pendingNetworkId: string | null
  connection: VirtualNetworkConnection | null
  error: NetworkConnectionError | null
}

