
import type { ReactNode } from 'react'

import { useSystemStore } from '../../../../core/state/system.store'
import { setupAssets } from '../../../../assets/setup.assets'

import './SetupEnvironment.css'

interface SetupEnvironmentProps {
  children: ReactNode
}

export default function SetupEnvironment({
  children,
}: SetupEnvironmentProps) {
  const quality = useSystemStore(
    (state) => state.preferences.graphicsQuality
  )

  const wallpaper = setupAssets.wallpapers[quality]

  return (
    <main
      className="wcos-setup-environment"
      data-rendering-profile={quality}
      aria-label="Programa de instalación de Windows"
    >
      <div
        className="wcos-setup-environment-background"
        style={{
          backgroundImage: `url("${wallpaper}")`,
        }}
        aria-hidden="true"
      />

      <div className="wcos-setup-environment-viewport">
        {children}
      </div>
    </main>
  )
}
