
import type { CSSProperties } from 'react'

import '../styles/oobe.progress-bar.css'

/* ========================================
   WCOS OOBE Presentation Foundation
   Progress Bar — V1.0
   ======================================== */

type OOBEProgressBarMode =
  | 'indeterminate'
  | 'determinate'

interface OOBEProgressBarProps {
  label: string
  mode?: OOBEProgressBarMode
  value?: number
  thickness?: number
  duration?: number
}

export function OOBEProgressBar({
  label,
  mode = 'indeterminate',
  value = 0,
  thickness = 4,
  duration = 1.6,
}: OOBEProgressBarProps) {

  const normalizedValue =
    Number.isFinite(value)
      ? Math.min(100, Math.max(0, value))
      : 0

  const normalizedThickness =
    Number.isFinite(thickness) &&
    thickness > 0
      ? thickness
      : 4

  const normalizedDuration =
    Number.isFinite(duration) &&
    duration > 0
      ? duration
      : 1.6

  const determinate =
    mode === 'determinate'

  const style = {
    '--oobe-progress-thickness':
      `${normalizedThickness}px`,

    '--oobe-progress-duration':
      `${normalizedDuration}s`,

    '--oobe-progress-value':
      `${normalizedValue}%`,
  } as CSSProperties

  return (
    <div
      className="wcos-oobe-progress-bar"
      data-mode={mode}
      role="progressbar"
      aria-label={label}
      aria-valuemin={determinate ? 0 : undefined}
      aria-valuemax={determinate ? 100 : undefined}
      aria-valuenow={
        determinate
          ? normalizedValue
          : undefined
      }
      style={style}
    >
      <div
        className="wcos-oobe-progress-bar-track"
        aria-hidden="true"
      >
        <div
          className="wcos-oobe-progress-bar-indicator"
        />
      </div>
    </div>
  )
}
