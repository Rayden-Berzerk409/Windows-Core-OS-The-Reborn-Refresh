
import type {
  CSSProperties,
  ReactNode,
} from 'react'

import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../core/state/system.store'

import { setupAssets } from '../../../assets/setup.assets'
import arubaBackdrop from '../../../assets/shells/aruba/wallpapers/wave-blurred.webp'
import oasisBackdrop from '../../../assets/shells/oasis/places/oasis-blurred.webp'
import kioskBackdrop from '../../../assets/shells/kiosk/wallpapers/cloud-blurred.webp'
import scarlettBackdrop from '../../../assets/shells/scarlett/wallpapers/emerald-blurred.webp'

import { useOOBETransition } from '../core/oobe-transition'

import { OOBEProgressRing } from './OOBEProgressRing'

import '../styles/oobe.foundation.css'

interface OOBELayoutProps {
  children: ReactNode
  illustration?: ReactNode
  actions?: ReactNode
  utilities?: ReactNode
  variant?: 'split' | 'centered'
  busy?: boolean
  entrance?: boolean
}

export function OOBELayout({
  children,
  illustration,
  actions,
  utilities,
  variant = 'split',
  busy = false,
  entrance = false,
}: OOBELayoutProps) {
  const { t } = useTranslation('oobe')

  const { loading, duration, keepsIllustration } =
    useOOBETransition()

  const quality = useSystemStore(
    (state) => state.preferences.graphicsQuality,
  )

  const shell = useSystemStore(
    (state) => state.setupEdition.installationTarget,
  )

  const wallpaper = shell === 'aruba' ? arubaBackdrop
    : shell === 'scarlett' ? scarlettBackdrop
    : shell === 'kiosk' ? kioskBackdrop
    : shell === 'oasis' ? oasisBackdrop
    : setupAssets.wallpapers[quality]

  const layoutStyle = {
    '--oobe-wallpaper': `url("${wallpaper}")`,
    '--oobe-loading-time': `${duration}ms`,
  } as CSSProperties

  return (
    <div
      className="wcos-oobe-layout"
      data-variant={variant}
      data-rendering-profile={quality}
      data-loading={loading}
      data-entrance={entrance || undefined}
      data-keeps-illustration={keepsIllustration}
      aria-busy={busy || loading}
      style={layoutStyle}
    >
      <div className="wcos-oobe-frame">

        <div className="wcos-oobe-surface">

          {variant === 'split' && (
            <div className="wcos-oobe-visual">
              {illustration}
            </div>
          )}

          <div className="wcos-oobe-panel" inert={loading}>
            <section className="wcos-oobe-content">
              {children}
            </section>

            {actions && (
              <footer className="wcos-oobe-footer">
                {actions}
              </footer>
            )}
          </div>

          {loading && (
            <div className="wcos-oobe-loading" role="status">
              <OOBEProgressRing label={t('account.wait')} />
            </div>
          )}

        </div>

        {utilities && (
          <div className="wcos-oobe-utilities">
            {utilities}
          </div>
        )}

      </div>
    </div>
  )
}
