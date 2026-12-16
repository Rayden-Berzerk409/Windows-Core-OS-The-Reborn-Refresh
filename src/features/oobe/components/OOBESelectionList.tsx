
import { useId } from 'react'

interface OOBESelectionOption<T extends string> {
  value: T
  label: string
}

interface OOBESelectionListProps<T extends string> {
  label: string
  options: readonly OOBESelectionOption<T>[]
  value: T | null
  onChange: (value: T) => void
}

export function OOBESelectionList<T extends string>({
  label,
  options,
  value,
  onChange,
}: OOBESelectionListProps<T>) {
  const groupName = useId()

  return (
    <div
      className="wcos-oobe-selection-list"
      role="radiogroup"
      aria-label={label}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="wcos-oobe-selection-item"
          data-selected={value === option.value}
        >
          <input
            type="radio"
            name={groupName}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />

          <span className="wcos-oobe-selection-indicator" />

          <span className="wcos-oobe-selection-label">
            {option.label}
          </span>
        </label>
      ))}
    </div>
  )
}
