
import type { ReactNode } from 'react'

import './SetupWindow.css'

interface SetupWindowProps {
  children: ReactNode
  titleBar?: ReactNode
  branding?: ReactNode
  navigation?: ReactNode
  entrance?: boolean
}

export default function SetupWindow({
  children,
  titleBar,
  branding,
  navigation,
  entrance = false,
}: SetupWindowProps) {
  return (
    <section
      className="wcos-setup-window wcos-solid wcos-elevation-medium"
      aria-label="Ventana de instalación de Windows"
      data-has-branding={Boolean(branding)}
      data-entrance={entrance || undefined}
    >
      {titleBar && (
        <div className="wcos-setup-window-titlebar">
          {titleBar}
        </div>
      )}

      {branding && (
        <aside className="wcos-setup-window-branding">
          {branding}
        </aside>
      )}

      <div className="wcos-setup-window-functional">
        <div className="wcos-setup-window-content">
          {children}
        </div>

        {navigation && (
          <div className="wcos-setup-window-navigation">
            {navigation}
          </div>
        )}
      </div>
    </section>
  )
}
