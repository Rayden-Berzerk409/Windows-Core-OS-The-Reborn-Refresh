
import {
  Accessibility24Regular,
  Speaker224Regular,
} from '@fluentui/react-icons'

interface OOBEUtilityBarProps {
  accessibilityLabel: string
  volumeLabel: string
  onAccessibility?: () => void
  onVolume?: () => void
}

export function OOBEUtilityBar({
  accessibilityLabel,
  volumeLabel,
  onAccessibility,
  onVolume,
}: OOBEUtilityBarProps) {
  return (
    <div className="wcos-oobe-utility-bar">

      <button
        type="button"
        className="wcos-oobe-utility-button"
        aria-label={accessibilityLabel}
        title={accessibilityLabel}
        disabled={!onAccessibility}
        onClick={onAccessibility}
      >
        <Accessibility24Regular aria-hidden="true" />
      </button>

      <button
        type="button"
        className="wcos-oobe-utility-button"
        aria-label={volumeLabel}
        title={volumeLabel}
        disabled={!onVolume}
        onClick={onVolume}
      >
        <Speaker224Regular aria-hidden="true" />
      </button>

    </div>
  )
}
