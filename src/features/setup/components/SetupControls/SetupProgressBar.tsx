
import {
  useId,
  type CSSProperties,
} from 'react'

import './SetupProgressBar.css'

export type SetupProgressBarMode =
  | 'determinate'
  | 'indeterminate'

export type SetupProgressBarStatus =
  | 'normal'
  | 'paused'
  | 'error'
  | 'success'

interface SetupProgressBarProps {
  label?: string
  value?: number
  mode?: SetupProgressBarMode
  status?: SetupProgressBarStatus
  showPercentage?: boolean
  description?: string
  thickness?: number
  reducedMotion?: boolean
  ariaLabel?: string
}

export default function SetupProgressBar({
  label,
  value = 0,
  mode = 'determinate',
  status = 'normal',
  showPercentage = false,
  description,
  thickness = 4,
  reducedMotion = false,
  ariaLabel = 'Progreso de la operación',
}: SetupProgressBarProps) {
  const id = useId()

  const labelId = `${id}-label`
  const descriptionId = `${id}-description`

  const isDeterminate = mode === 'determinate'

  const safeValue = Number.isFinite(value)
    ? Math.min(100, Math.max(0, value))
    : 0

  const safeThickness = Number.isFinite(thickness)
    ? Math.max(2, thickness)
    : 4

  const displayValue = Math.round(safeValue)

  const shouldShowPercentage =
    isDeterminate && showPercentage

  const progressStyle = {
    '--setup-progress-value': `${safeValue}%`,
    '--setup-progress-thickness': `${safeThickness}px`,
  } as CSSProperties

  const statusText = {
    normal: '',
    paused: 'En pausa',
    error: 'Error',
    success: 'Completado',
  }[status]

  const accessibleValue = isDeterminate
    ? `${displayValue}%${
        statusText ? ` — ${statusText}` : ''
      }`
    : undefined

  return (
    <div
      className="wcos-setup-progress"
      data-mode={mode}
      data-status={status}
      data-reduced-motion={reducedMotion}
      style={progressStyle}
    >
      {(label || shouldShowPercentage) && (
        <div className="wcos-setup-progress-header">
          {label && (
            <span
              id={labelId}
              className="wcos-setup-progress-label"
            >
              {label}
            </span>
          )}

          {shouldShowPercentage && (
            <span
              className="wcos-setup-progress-percentage"
              aria-hidden="true"
            >
              {displayValue}%
            </span>
          )}
        </div>
      )}

      <div
        className="wcos-setup-progress-track"
        role="progressbar"
        aria-labelledby={label ? labelId : undefined}
        aria-label={!label ? ariaLabel : undefined}
        aria-describedby={
          description || statusText
            ? descriptionId
            : undefined
        }
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={
          isDeterminate ? safeValue : undefined
        }
        aria-valuetext={accessibleValue}
      >
        <div
          className="wcos-setup-progress-fill"
          aria-hidden="true"
        />
      </div>

      {(description || statusText) && (
        <span
          id={descriptionId}
          className="wcos-setup-progress-description"
        >
          {statusText && (
            <span className="wcos-setup-progress-status">
              {statusText}
              {description ? ' — ' : ''}
            </span>
          )}

          {description}
        </span>
      )}
    </div>
  )
}
