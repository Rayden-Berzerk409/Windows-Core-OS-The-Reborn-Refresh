
import type {
  NetworkSignalStrength,
} from '../../../../core/network'

interface NetworkSignalIconProps {
  strength: NetworkSignalStrength
}

export function NetworkSignalIcon({
  strength,
}: NetworkSignalIconProps) {
  return (
    <svg
      className="wcos-oobe-network-signal"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <g
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <path
          d="M2 7 Q12 -2 22 7"
          opacity={strength >= 4 ? 1 : 0.18}
        />

        <path
          d="M5 11 Q12 4 19 11"
          opacity={strength >= 3 ? 1 : 0.18}
        />

        <path
          d="M8 15 Q12 11 16 15"
          opacity={strength >= 2 ? 1 : 0.18}
        />
      </g>

      <circle
        cx="12"
        cy="19"
        r="1.5"
        fill="currentColor"
        opacity={strength >= 1 ? 1 : 0.18}
      />
    </svg>
  )
}
