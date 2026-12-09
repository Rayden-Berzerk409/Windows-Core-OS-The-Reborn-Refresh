
import { useId } from 'react'
import type { ReactNode } from 'react'

import './SetupOptionCard.css'

export interface SetupOptionCardProps {
  name: string
  value: string
  title: string
  description: string
  icon: ReactNode
  checked: boolean
  disabled?: boolean
  onChange: (value: string) => void
}

export default function SetupOptionCard({
  name,
  value,
  title,
  description,
  icon,
  checked,
  disabled = false,
  onChange,
}: SetupOptionCardProps) {
  const id = useId()

  const titleId = `${id}-title`
  const descriptionId = `${id}-description`

  return (
    <label className="wcos-setup-option-card">
      <input
        className="wcos-setup-option-input"
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onChange={event => {
          if (event.currentTarget.checked) {
            onChange(value)
          }
        }}
      />

      <span className="wcos-setup-option-surface">
        <span
          className="wcos-setup-option-icon"
          aria-hidden="true"
        >
          {icon}
        </span>

        <span className="wcos-setup-option-content">
          <span
            id={titleId}
            className="wcos-setup-option-title"
          >
            {title}
          </span>

          <span
            id={descriptionId}
            className="wcos-setup-option-description"
          >
            {description}
          </span>
        </span>

        <span
          className="wcos-setup-option-indicator"
          aria-hidden="true"
        />
      </span>
    </label>
  )
}
