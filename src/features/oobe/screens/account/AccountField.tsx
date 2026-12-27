import { useId, type ComponentProps, type ReactNode } from 'react'

interface AccountFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  label: string
  error?: string | null
  suffix?: ReactNode
  onSubmit?: () => void
}

export function AccountField({
  label,
  error,
  suffix,
  onSubmit,
  ...input
}: AccountFieldProps) {
  const id = useId()
  const errorId = useId()

  return (
    <div className="wcos-oobe-field">
      <label htmlFor={id}>{label}</label>

      <div className="wcos-oobe-field-box" data-invalid={Boolean(error)}>
        <input
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          {...input}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onKeyDown={event => {
            if (event.key === 'Enter') onSubmit?.()
          }}
        />
        {suffix && <span className="wcos-oobe-field-suffix">{suffix}</span>}
      </div>

      {error && (
        <p id={errorId} className="wcos-oobe-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
