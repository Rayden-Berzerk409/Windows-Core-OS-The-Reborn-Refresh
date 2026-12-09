
import type { ReactNode } from 'react'

import './SetupNavigation.css'

interface SetupNavigationProps {
  primary?: ReactNode
  secondary?: ReactNode
  auxiliary?: ReactNode
  reducedMotion?: boolean
  effectiveTheme?: 'light' | 'dark'
}

export default function SetupNavigation({
  primary,
  secondary,
  auxiliary,
  reducedMotion = false,
  effectiveTheme = 'dark',
}: SetupNavigationProps) {
  if (!primary && !secondary && !auxiliary) {
    return null
  }

  return (
    <nav
      className="wcos-setup-navigation"
      aria-label="Navegación de instalación"
      data-reduced-motion={reducedMotion}
      data-theme={effectiveTheme}
    >
      {auxiliary && (
        <div className="wcos-setup-navigation-auxiliary">
          {auxiliary}
        </div>
      )}

      <div className="wcos-setup-navigation-actions">
        {secondary}
        {primary}
      </div>
    </nav>
  )
}
