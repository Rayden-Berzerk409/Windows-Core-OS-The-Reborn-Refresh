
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

      <div className="wcos-oobe-action-start">
        {back && (
          <button
            type="button"
            className="wcos-oobe-button"
            data-appearance="subtle"
            disabled={back.disabled}
            onClick={back.onClick}
          >
            <ArrowLeft24Regular aria-hidden="true" />
            {back.label}
          </button>
        )}
      </div>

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