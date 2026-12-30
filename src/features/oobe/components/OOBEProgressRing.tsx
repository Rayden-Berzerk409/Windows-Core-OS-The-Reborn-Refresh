
import type { CSSProperties } from 'react'

interface OOBEProgressRingProps {
  label: string
  size?: number
  duration?: number
}

export function OOBEProgressRing({
  label,
  size = 64,
  duration = 1.4,
}: OOBEProgressRingProps) {
  const style = {
    width: size,
    height: size,
    '--oobe-ring-duration': `${duration}s`,
  } as CSSProperties

  return (
    <span
      className="wcos-oobe-progress-ring"
      role="progressbar"
      aria-label={label}
      style={style}
    >
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
      >
        <circle
          className="wcos-oobe-progress-track"
          cx="24"
          cy="24"
          r="21"
          fill="none"
          strokeWidth="5.5"
        />

        <circle
          cx="24"
          cy="24"
          r="21"
          fill="none"
          stroke="currentColor"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  )
}
