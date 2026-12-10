
import {
  setupAssets,
  type SetupShellIdentity,
} from '../../../../assets/setup.assets'

import './SetupBrandingPanel.css'

interface SetupBrandingPanelProps {
  shell?: SetupShellIdentity
  reducedMotion?: boolean
}

const shellIdentities = Object.keys(
  setupAssets.shellBackgrounds
) as SetupShellIdentity[]

export default function SetupBrandingPanel({
  shell = 'windows10x',
  reducedMotion = false,
}: SetupBrandingPanelProps) {
  return (
    <div
      className="wcos-setup-branding-panel"
      data-shell={shell}
      data-reduced-motion={reducedMotion}
    >
      <div
        className="wcos-setup-branding-backgrounds"
        aria-hidden="true"
      >
        {shellIdentities.map((identity) => (
          <div
            key={identity}
            className="wcos-setup-branding-layer"
            data-active={identity === shell}
            style={{
              backgroundImage:
                setupAssets.shellBackgrounds[identity],
            }}
          />
        ))}
      </div>

      <div
        className="wcos-setup-branding-shade"
        aria-hidden="true"
      />

      <div className="wcos-setup-branding-logo-container">
        <img
          className="wcos-setup-branding-logo"
          src={setupAssets.branding.logoWhite}
          alt="Windows Core OS — The Reborn"
          draggable={false}
        />
      </div>
    </div>
  )
}
