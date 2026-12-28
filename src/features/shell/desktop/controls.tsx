import type { CSSProperties } from 'react'

export function Switch({ label, checked, disabled, onChange }: {
  label: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="x10-switch">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled}
        onChange={event => onChange(event.target.checked)} />
    </label>
  )
}

export function Slider({ label, value, min = 0, onChange, onCommit }: {
  label: string
  value: number
  min?: number
  onChange: (value: number) => void
  onCommit?: () => void
}) {
  const fill = (value - min) / (100 - min) * 100
  return (
    <input className="x10-slider" type="range" min={min} max={100} value={value}
      aria-label={label} style={{ '--fill': `${fill}%` } as CSSProperties}
      onChange={event => onChange(Number(event.target.value))}
      onPointerUp={onCommit} />
  )
}
