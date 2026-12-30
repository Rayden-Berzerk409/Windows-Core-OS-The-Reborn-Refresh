import { useEffect, useState } from 'react'

import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'
import { BootBranding } from './components/BootBranding'
import { BootHint } from './components/BootHint'
import { WindowsLoadingRing } from './components/WindowsLoadingRing'
import './BootExperience.css'

const stages = ['dark', 'oem-power-on', 'boot-manager-loading', 'ring-only', 'blackout'] as const
const times = { authentic: [900, 2600, 5000, 4000, 200], express: [400, 1500, 1500, 1000, 200] } as const

/* Every start after the installation: the same one that leads to the Setup.
   Core Recovery only needs the part of the computer. */
export function PowerOn({ from, only = false, onDone }: { from: 'post' | 'loader'; only?: boolean; onDone: () => void }) {
  const { oemProfile, dellLogoVariant, experienceMode } = useSystemStore(state => state.preferences)
  const { reducedMotion } = useSystemEnvironment()
  const [at, setAt] = useState(from === 'post' ? 0 : 2)
  const last = only ? 1 : stages.length - 1
  const stage = stages[at]

  useEffect(() => {
    const timer = window.setTimeout(() => { if (at < last) setAt(at + 1); else onDone() }, times[experienceMode][at])
    return () => window.clearTimeout(timer)
  }, [at, experienceMode, last, onDone])

  return <main className="wcos-boot-surface" data-stage={stage}>
    {(stage === 'oem-power-on' || stage === 'boot-manager-loading') && <BootBranding oem={oemProfile} dellLogoVariant={dellLogoVariant} />}
    {stage === 'oem-power-on' && <BootHint oem={oemProfile} />}
    {(stage === 'boot-manager-loading' || stage === 'ring-only') && <WindowsLoadingRing reducedMotion={reducedMotion} />}
  </main>
}
