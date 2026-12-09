
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from 'react'

import {
  Checkmark16Regular,
  Subtract16Regular,
} from '@fluentui/react-icons'

import './SetupSelectionControls.css'

interface SetupCheckBoxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  description?: string
  indeterminate?: boolean
  disabled?: boolean
  required?: boolean
  name?: string
  id?: string
}

export default function SetupCheckBox({
  checked,
  onChange,
  label,
  description,
  indeterminate = false,
  disabled = false,
  required = false,
  name,
  id: customId,
}: SetupCheckBoxProps) {
  const generatedId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const inputId = customId ?? generatedId
  const descriptionId = `${inputId}-description`

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate
    }
  }, [indeterminate, checked])

  return (
    <label
      htmlFor={inputId}
      className="
        wcos-setup-selection-control
        wcos-setup-checkbox
      "
      data-disabled={disabled}
    >
      <input
        ref={inputRef}
        id={inputId}
        name={name}
        type="checkbox"
        className="wcos-setup-selection-input"
        checked={checked}
        disabled={disabled}
        required={required}
        aria-describedby={
          description ? descriptionId : undefined
        }
        onChange={(event) => {
          onChange(event.target.checked)
        }}
      />

      <span
        className="
          wcos-setup-selection-indicator
          wcos-setup-checkbox-indicator
        "
        aria-hidden="true"
      >
        <Checkmark16Regular
          className="wcos-setup-checkbox-checkmark"
        />

        <Subtract16Regular
          className="wcos-setup-checkbox-mixed"
        />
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
