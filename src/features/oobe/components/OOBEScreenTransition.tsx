import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { useTranslation } from 'react-i18next'

import { useSystemEnvironment } from '../../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../../core/state/system.store'

import type { OOBEScreenId } from '../core/oobe.types'

import {
  OOBETransitionContext,
  resolveLoadingTime,
  sharesIllustration,
} from '../core/oobe-transition'

import { OOBELayout } from './OOBELayout'
import { OOBEUtilityBar } from './OOBEUtilityBar'

/* The window needs this long to open before the first page. */
const entranceTime = 1400

interface OOBEScreenTransitionProps {
  screen: OOBEScreenId
  renderScreen: (screen: OOBEScreenId) => ReactNode
}

/* The session moves at once; the previous screen stays mounted,
   and inert, until the next one has "loaded". */
export function OOBEScreenTransition({
  screen,
  renderScreen,
}: OOBEScreenTransitionProps) {
  const { t } = useTranslation('oobe')
  const { reducedMotion } = useSystemEnvironment()
  const mode = useSystemStore(state => state.preferences.experienceMode)

  const [displayed, setDisplayed] = useState<OOBEScreenId | null>(null)

  const loading = displayed !== screen
  const duration = Math.max(resolveLoadingTime(displayed, screen, mode), displayed === null ? entranceTime : 0)
  const keepsIllustration = sharesIllustration(displayed, screen)

  useEffect(() => {
    if (!loading) return

    const timer = window.setTimeout(() => setDisplayed(screen), duration)
    return () => window.clearTimeout(timer)
  }, [loading, screen, duration])

  const transition = useMemo(
    () => ({ loading, duration, keepsIllustration }),
    [loading, duration, keepsIllustration],
  )

  return (
    <OOBETransitionContext.Provider value={transition}>
      {displayed === null
        ? <OOBELayout
            entrance={!reducedMotion}
            utilities={
              <OOBEUtilityBar
                accessibilityLabel={t('utilities.accessibility')}
                volumeLabel={t('utilities.volume')}
              />
            }
          >{null}</OOBELayout>
        : renderScreen(displayed)}
    </OOBETransitionContext.Provider>
  )
}
