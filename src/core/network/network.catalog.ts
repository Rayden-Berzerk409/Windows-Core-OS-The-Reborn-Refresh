
import type {
  VirtualNetwork,
} from './network.types'

/* ========================================
   WCOS Virtual Network Environment
   Default Network Catalog
   ======================================== */

export const virtualNetworkCatalog:
  readonly VirtualNetwork[] = [
    {
      id: 'synertek-fiber-5g',
      name: 'Synertek Fiber 5G',
      interfaceType: 'wifi',
      security: 'wpa3',
      signalStrength: 4,
      frequency: '5GHz',
      available: true,
      internetAvailable: true,
    },
    {
      id: 'wcos-development',
      name: 'WCOS Development Network',
      interfaceType: 'wifi',
      security: 'wpa2',
      signalStrength: 3,
      frequency: '5GHz',
      available: true,
      internetAvailable: true,
    },
    {
      id: 'synertek-fiber-24g',
      name: 'Synertek Fiber 2.4G',
      interfaceType: 'wifi',
      security: 'wpa2',
      signalStrength: 3,
      frequency: '2.4GHz',
      available: true,
      internetAvailable: true,
    },
    {
      id: 'guest-network',
      name: 'Guest Network',
      interfaceType: 'wifi',
      security: 'open',
      signalStrength: 2,
      frequency: '2.4GHz',
      available: true,
      internetAvailable: true,
    },
    {
      id: 'ethernet',
      name: 'Ethernet',
      interfaceType: 'ethernet',
      security: 'open',
      signalStrength: 0,
      available: false,
      internetAvailable: false,
    },
  ]

export function createVirtualNetworkCatalog():
  VirtualNetwork[] {
  return virtualNetworkCatalog.map(
    (network) => ({ ...network }),
  )
}
