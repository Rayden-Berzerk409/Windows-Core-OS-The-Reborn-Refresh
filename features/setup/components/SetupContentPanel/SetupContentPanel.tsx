
import {
  useId,
  type ReactNode,
} from 'react'

import './SetupContentPanel.css'

interface SetupContentPanelProps {
  title: string
  subtitle?: string
  description?: ReactNode
  children?: ReactNode
  screenKey?: string
  reducedMotion?: boolean
}

export default function SetupContentPanel({
  title,
  subtitle,
  description,
  children,
  screenKey = 'default',
  reducedMotion = false,
}: SetupContentPanelProps) {
  const titleId = useId()
  const descriptionId = useId()

  return (
    <section
      className="wcos-setup-content-panel"
      data-reduced-motion={reducedMotion}
      aria-labelledby={titleId}
      aria-describedby={
        description ? descriptionId : undefined
      }
    >
      <div
        key={screenKey}
        className="wcos-setup-screen"
      >
        <header className="wcos-setup-content-header">
          <h1
            id={titleId}
            className="wcos-setup-content-title"
          >
            {title}
          </h1>

          {subtitle && (
            <p className="wcos-setup-content-subtitle">
              {subtitle}
            </p>
          )}
        </header>

        {description && (
          <div
            id={descriptionId}
            className="wcos-setup-content-description"
          >
            {description}
          </div>
        )}

        {children && (
          <div className="wcos-setup-content-body">
            {children}
          </div>
        )}
      </div>
    </section>
  )
}
