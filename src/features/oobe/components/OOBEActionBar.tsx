
import {
  ArrowLeft24Regular,
} from '@fluentui/react-icons'

interface OOBEAction {
  label: string
  onClick: () => void
  disabled?: boolean
}

interface OOBEActionBarProps {
  primary?: OOBEAction
  secondary?: OOBEAction
  back?: OOBEAction
}

export function OOBEActionBar({
  primary,
  secondary,
  back,
}: OOBEActionBarProps) {
  return (
    <div className="wcos-oobe-action-bar">

      {back && (
        <button
          type="button"
          className="wcos-oobe-back-button"
          aria-label={back.label}
          title={back.label}
          disabled={back.disabled}
          onClick={back.onClick}
        >
          <ArrowLeft24Regular aria-hidden="true" />
        </button>
      )}

      <div className="wcos-oobe-action-end">
        {secondary && (
          <button
            type="button"
            className="wcos-oobe-button"
            data-appearance="secondary"
            disabled={secondary.disabled}
            onClick={secondary.onClick}
          >
            {secondary.label}
          </button>
        )}

        {primary && (
          <button
            type="button"
            className="wcos-oobe-button"
            data-appearance="primary"
            disabled={primary.disabled}
            onClick={primary.onClick}
          >
            {primary.label}
          </button>
        )}
      </div>

    </div>
  )
}
