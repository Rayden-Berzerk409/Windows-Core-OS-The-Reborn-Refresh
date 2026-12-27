import { useEffect } from 'react'
import { ArrowSync24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../../core/state/system.store'
import { oobeAssets } from '../../../../assets/oobe/oobe.assets'
import { useOOBEStore } from '../../core/oobe.store'

import { OOBELayout } from '../../components/OOBELayout'
import { OOBEIllustrationHost } from '../../components/OOBEIllustrationHost'
import { OOBEProgressRing } from '../../components/OOBEProgressRing'
import { OOBEUtilityBar } from '../../components/OOBEUtilityBar'

import './device-setup.css'

/* Milliseconds. The first and last waits match the 2023 concept;
   Windows 11 adds the one that follows the usage type. */
const updatePhases = {
  updates: {
    illustration: 'updateDiscovery',
    label: 'updates.checking',
    authentic: 27800,
    express: 4000,
  },
  'feature-updates': {
    illustration: 'featureUpdate',
    label: 'updates.checkingAvailable',
    authentic: 10000,
    express: 3000,
  },
  'final-updates': {
    illustration: 'featureUpdate',
    label: 'updates.checking',
    authentic: 13000,
    express: 3000,
  },
} as const

interface UpdateDiscoveryScreenProps {
  phase: keyof typeof updatePhases
}

export function UpdateDiscoveryScreen({
  phase,
}: UpdateDiscoveryScreenProps) {
  const { t } = useTranslation('oobe')
  const mode = useSystemStore(state => state.preferences.experienceMode)

  const { illustration, label, [mode]: duration } = updatePhases[phase]

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const oobe = useOOBEStore.getState()
      if (oobe.currentScreen === phase) oobe.next()
    }, duration)

    return () => window.clearTimeout(timer)
  }, [phase, duration])

  return (
    <OOBELayout
      busy
      illustration={
        <OOBEIllustrationHost
          asset={oobeAssets.illustrations[illustration]}
          fallback={<ArrowSync24Regular />}
        />
      }
      utilities={
        <OOBEUtilityBar
          accessibilityLabel={t('utilities.accessibility')}
          volumeLabel={t('utilities.volume')}
        />
      }
    >
      <div className="wcos-oobe-update-discovery" role="status">
        <OOBEProgressRing label={t(label)} />
        <p>{t(label)}</p>
      </div>
    </OOBELayout>
  )
}
