
import type { ReactNode } from 'react'

import '../styles/oobe.foundation.css'

interface OOBELayoutProps {
  children: ReactNode
  illustration?: ReactNode
  actions?: ReactNode
  utilities?: ReactNode
  variant?: 'split' | 'centered'
  busy?: boolean
}

export function OOBELayout({
  children,
  illustration,
  actions,
  utilities,
  variant = 'split',
  busy = false,
}: OOBELayoutProps) {
  return (
    <div
      className="wcos-oobe-layout"
      data-variant={variant}
      aria-busy={busy}
    >
      <div className="wcos-oobe-surface">

        <div className="wcos-oobe-body">

          {variant === 'split' && illustration && (
            <div className="wcos-oobe-visual">
              {illustration}
            </div>
          )}

          <section className="wcos-oobe-content">
            {children}
          </section>

        </div>

        {actions && (
          <footer className="wcos-oobe-footer">
            {actions}
          </footer>
        )}

      </div>

      {utilities && (
        <div className="wcos-oobe-utilities">
          {utilities}
        </div>
      )}
    </div>
  )
}
