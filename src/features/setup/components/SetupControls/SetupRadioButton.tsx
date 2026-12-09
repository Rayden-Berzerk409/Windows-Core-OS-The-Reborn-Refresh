
import {
  useId,
  type ReactNode,
} from 'react'

import './SetupSelectionControls.css'

interface SetupRadioButtonProps {
  name: string
  value: string
  checked: boolean
  onChange: (value: string) => void
  label: ReactNode
  description?: string
  disabled?: boolean
  required?: boolean
  id?: string
}

export default function SetupRadioButton({
  name,
  value,
  checked,
  onChange,
  label,
  description,
  disabled = false,
  required = false,
  id: customId,
}: SetupRadioButtonProps) {
  const generatedId = useId()
  const inputId = customId ?? generatedId
  const descriptionId = `${inputId}-description`

  return (
    <label
      htmlFor={inputId}
      className="
        wcos-setup-selection-control
        wcos-setup-radio
      "
      data-disabled={disabled}
    >
      <input
        id={inputId}
        className="wcos-setup-selection-input"
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        required={required}
        aria-describedby={
          description ? descriptionId : undefined
        }
        onChange={(event) => {
          if (event.target.checked) {
            onChange(value)
          }
        }}
      />

      <span
        className="
          wcos-setup-selection-indicator
          wcos-setup-radio-indicator
        "
        aria-hidden="true"
      >
        <span className="wcos-setup-radio-dot" />
      </span>

      <span className="wcos-setup-selection-content">
        <span className="wcos-setup-selection-label">
          {label}
        </span>

        {description && (
          <span
            id={descriptionId}
            className="wcos-setup-selection-description"
          >
            {description}
          </span>
        )}
      </span>
    </label>
  )
}
