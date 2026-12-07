
import {
  useId,
  useRef,
  type InputHTMLAttributes,
} from 'react'

import {
  Dismiss16Regular,
  ErrorCircle16Regular,
} from '@fluentui/react-icons'

import { useTranslation } from 'react-i18next'
import './SetupTextBox.css'

interface SetupTextBoxProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange' | 'defaultValue'
  > {
  label: string
  value: string
  onChange: (value: string) => void
  description?: string
  error?: string
  clearable?: boolean
}

export default function SetupTextBox({
  label,
  value,
  onChange,
  description,
  error,
  clearable = false,
  disabled = false,
  readOnly = false,
  type = 'text',
  className = '',
  id: customId,
  ...props
}: SetupTextBoxProps) {
  const { t } = useTranslation('setup')
  const generatedId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const inputId = customId ?? generatedId
  const descriptionId = `${inputId}-description`
  const errorId = `${inputId}-error`

  const describedBy = [
    props['aria-describedby'],
    description ? descriptionId : undefined,
    error ? errorId : undefined,
  ].filter(Boolean).join(' ') || undefined

  const showClearButton =
    clearable &&
    value.length > 0 &&
    !disabled &&
    !readOnly

  function handleClear() {
    onChange('')
    inputRef.current?.focus()
  }

  return (
    <div
      className="wcos-setup-field wcos-setup-textbox"
      data-disabled={disabled}
      data-readonly={readOnly}
      data-invalid={Boolean(error)}
    >
      <label
        htmlFor={inputId}
        className="wcos-setup-field-label"
      >
        {label}
      </label>

      <div
        className="
          wcos-setup-control
          wcos-setup-textbox-surface
        "
        aria-disabled={disabled || undefined}
      >
        <input
          {...props}
          ref={inputRef}
          id={inputId}
          type={type}
          value={value}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={
            error ? true : props['aria-invalid']
          }
          aria-describedby={describedBy}
          className={`
            wcos-setup-textbox-input
            ${className}
          `.trim()}
          onChange={(event) =>
            onChange(event.target.value)
          }
        />

        {showClearButton && (
          <button
            type="button"
            className="wcos-setup-textbox-clear"
            aria-label={`${t('controls.clear')}: ${label}`}
            title={t('controls.clear')}
            onMouseDown={(event) =>
              event.preventDefault()
            }
            onClick={handleClear}
          >
            <Dismiss16Regular aria-hidden="true" />
          </button>
        )}

        <span
          className="wcos-setup-textbox-indicator"
          aria-hidden="true"
        />
      </div>

      {description && (
        <div
          id={descriptionId}
          className="wcos-setup-field-description"
        >
          {description}
        </div>
      )}

      {error && (
        <div
          id={errorId}
          className="wcos-setup-textbox-error"
          role="alert"
        >
          <ErrorCircle16Regular aria-hidden="true" />

          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
