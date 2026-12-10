
import type { ReactNode } from 'react'

import './SetupControls.css'

interface SetupControlsProviderProps {
  children: ReactNode
  effectiveTheme: 'light' | 'dark'
  reducedMotion?: boolean
}

export default function SetupControlsProvider({
  children,
  effectiveTheme,
  reducedMotion = false,
}: SetupControlsProviderProps) {
  return (
    <div
      className="wcos-setup-controls"
      data-theme={effectiveTheme}
      data-reduced-motion={reducedMotion}
    >
      {children}
    </div>
  )
}
