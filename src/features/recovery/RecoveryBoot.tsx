import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'
import { PowerOn } from '../boot/PowerOn'
import { BootBranding } from '../boot/components/BootBranding'
import { WindowsLoadingRing } from '../boot/components/WindowsLoadingRing'
import { isExpress } from './core/recovery.hooks'
import { useRecoveryStore } from './core/recovery.store'

/* From the logo of the computer to the environment that runs in memory. */
export function RecoveryBoot() {
  const { t } = useTranslation('recovery')
  const { reducedMotion } = useSystemEnvironment()
  const { oemProfile, dellLogoVariant } = useSystemStore(state => state.preferences)
  const entry = useSystemStore(state => state.recoveryEntry)
  const post = useSystemStore(state => state.powerOn !== null)
  const [step, setStep] = useState(0)
  const automatic = entry === 'failures'
  const steps = automatic ? ['', 'preparing', 'diagnosing'] : entry === 'cloud' ? ['', 'memory'] : ['', 'loading']
  const count = steps.length

  useEffect(() => {
    if (post) return
    const time = (step === 0 ? 1800 : 3600) * (isExpress() ? .4 : 1)
    const timer = window.setTimeout(() => {
      if (step < count - 1) setStep(step + 1)
      else {
        if (automatic) useRecoveryStore.setState({ first: 'startup' })
        useRecoveryStore.getState().ready()
      }
    }, time)
    return () => window.clearTimeout(timer)
  }, [automatic, count, post, step])

  if (post) return <PowerOn from="post" only onDone={useSystemStore.getState().finishPowerOn} />

  return <main className="wcos-boot-surface rc-boot">
    <BootBranding oem={oemProfile} dellLogoVariant={dellLogoVariant} />
    <WindowsLoadingRing reducedMotion={reducedMotion} />
    <p role="status">{steps[step] && t(`boot.${steps[step]}`)}</p>
  </main>
}
