
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import type {
  VirtualNetwork,
  VirtualNetworkConnection,
} from '../../../../core/network'

import { NetworkSignalIcon } from './NetworkSignalIcon'

interface NetworkSelectionListProps {
  networks: readonly VirtualNetwork[]
  selectedNetworkId: string | null
  connection: VirtualNetworkConnection | null
  disabled?: boolean
  onSelect: (networkId: string) => void
  renderDetails: (network: VirtualNetwork) => ReactNode
}

export function NetworkSelectionList({
  networks,
  selectedNetworkId,
  connection,
  disabled = false,
  onSelect,
  renderDetails,
}: NetworkSelectionListProps) {
  const { t } = useTranslation('oobe')

  return (
    <div
      className="wcos-oobe-network-list"
      role="group"
      aria-label={t('network.availableNetworks')}
    >
      {networks.map((network) => {
        const connected =
          connection?.networkId === network.id

        const selected =
          selectedNetworkId === network.id

        const unavailable = !network.available

        const description = connected
          ? network.security === 'open'
            ? t('network.connected')
            : `${t('network.connected')} · ${t('network.secured')}`
          : unavailable
            ? t('network.unavailable')
            : network.security === 'open'
              ? t('network.open')
              : t('network.secured')

        return (
          <div
            key={network.id}
            className="wcos-oobe-network-item"
            data-selected={selected}
            data-connected={connected}
            data-disabled={unavailable}
          >
            <span
              className="wcos-oobe-network-indicator"
              aria-hidden="true"
            />

            <button
              type="button"
              className="wcos-oobe-network-header"
              aria-expanded={selected}
              disabled={disabled || unavailable}
              onClick={() => onSelect(network.id)}
            >
              {network.interfaceType === 'wifi' ? (
                <NetworkSignalIcon
                  strength={network.signalStrength}
                />
              ) : (
                <svg
                  className="wcos-oobe-network-signal"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="3"
                    width="18"
                    height="13"
                    rx="1"
                  />
                  <path d="M12 16 V21 M7 21 H17" />
                </svg>
              )}

              <span className="wcos-oobe-network-details">
                <span className="wcos-oobe-network-name">
                  {network.name}
                </span>

                {(selected || connected || unavailable) && (
                  <span className="wcos-oobe-network-description">
                    {description}
                  </span>
                )}
              </span>

              {network.security !== 'open' && (
                <svg
                  className="wcos-oobe-network-lock"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="7"
                    width="10"
                    height="7"
                    rx="1"
                  />
                  <path d="M5 7 V5 A3 3 0 0 1 11 5 V7" />
                </svg>
              )}
            </button>

            {selected && (
              <div className="wcos-oobe-network-expanded">
                {renderDetails(network)}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
