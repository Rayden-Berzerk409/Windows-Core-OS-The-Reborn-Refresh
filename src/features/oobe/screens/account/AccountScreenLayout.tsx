import type { ComponentProps, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { oobeAssets } from '../../../../assets/oobe/oobe.assets'

import { OOBELayout } from '../../components/OOBELayout'
import { OOBEIllustrationHost } from '../../components/OOBEIllustrationHost'
import { OOBEActionBar } from '../../components/OOBEActionBar'
import { OOBEUtilityBar } from '../../components/OOBEUtilityBar'

import './account-setup.css'

interface AccountScreenLayoutProps {
  illustration?: keyof typeof oobeAssets.illustrations
  fallback?: ReactNode
  // Replaces the illustration with interface drawn by the screen.
  visual?: ReactNode
  actions: ComponentProps<typeof OOBEActionBar>
  busy?: boolean
  children: ReactNode
}

/* Shared frame of the account, PIN and privacy screens. */
export function AccountScreenLayout({
  illustration,
  fallback,
  visual,
  actions,
  busy,
  children,
}: AccountScreenLayoutProps) {
  const { t } = useTranslation('oobe')

  return (
    <OOBELayout
      busy={busy}
      illustration={
        visual ?? (
          <OOBEIllustrationHost
            asset={
              illustration && oobeAssets.illustrations[illustration]
            }
            fallback={fallback}
          />
        )
      }
      actions={<OOBEActionBar {...actions} />}
      utilities={
        <OOBEUtilityBar
          accessibilityLabel={t('utilities.accessibility')}
          volumeLabel={t('utilities.volume')}
        />
      }
    >
      {children}
    </OOBELayout>
  )
}
