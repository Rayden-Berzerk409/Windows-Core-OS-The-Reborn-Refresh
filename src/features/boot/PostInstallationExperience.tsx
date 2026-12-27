import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { BootSession } from '../../core/boot/boot.types'
import { getPostBootProgress, getPreparationProgress, getFirstExperienceProgress } from '../../core/boot/device-preparation-timeline'
import { useSystemStore } from '../../core/state/system.store'
import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { BootBranding } from './components/BootBranding'
import { WindowsLoadingRing } from './components/WindowsLoadingRing'
import './BootExperience.css'
import './PostInstallationExperience.css'

export function PostInstallationExperience({ session }: { session: BootSession }) {
  const [elapsed, setElapsed] = useState(0)
  const { reducedMotion } = useSystemEnvironment()
  const { t } = useTranslation('setup')
  const first = session.context === 'installed-system'
  const contextualRestart =
  session.context === 'oobe-restart'
  useEffect(() => {
    const start = performance.now()
    let timer: number | undefined
    let cancelled = false
    function tick() {
      const state = useSystemStore.getState()
      if (cancelled || state.bootSession !== session || (state.phase !== 'boot' && state.phase !== 'device-preparation')) return
      const now = performance.now() - start
      let next: number | null
      const boot = getPostBootProgress(
  session.mode,
  first,
  now,
  contextualRestart,
)
      if (!boot.completed) next = boot.nextBoundaryMs
      else if (first) {
        if (state.phase === 'boot' && !state.beginDevicePreparation(session)) return
        const progress = getPreparationProgress(session.mode, now - boot.totalMs)
        if (progress.index >= 18) useSystemStore.getState().beginShellProvisioning(session)
        if (progress.completed) { useSystemStore.getState().completeDevicePreparation(session); return }
        next = boot.totalMs + progress.nextBoundaryMs!
      } else {
        const progress = getFirstExperienceProgress(session.mode, now - boot.totalMs)
        if (progress.completed) {
  if (contextualRestart) {
    state.completeOOBERestartBoot(session)
  } else {
    state.completeFirstExperienceBoot(session)
  }

  return
}
        next = boot.totalMs + progress.nextBoundaryMs
      }
      setElapsed(now)
      if (next !== null) timer = window.setTimeout(tick, Math.max(1, Math.ceil(next - (performance.now() - start))))
    }
    timer = window.setTimeout(tick, (session.mode === 'authentic' ? 2000 : 500))
    return () => { cancelled = true; if (timer !== undefined) window.clearTimeout(timer) }
  }, [session, first, contextualRestart])
  const boot = getPostBootProgress(
  session.mode,
  first,
  elapsed,
  contextualRestart,
)
  const prep = getPreparationProgress(session.mode, elapsed - boot.totalMs)
  const handover = !first && boot.completed
  const stage = boot.completed ? (first ? 'preparation' : 'handover') : boot.stage
  const showLogo = !handover && (stage === 'oem-power-on' || stage === 'boot-manager-loading' || stage === 'oem-reveal' || stage === 'initial-wait' || stage === 'preparation')
  const showRing = stage !== 'oem-power-on' && stage !== 'blackout' && stage !== 'oem-reveal'
  const message = first && boot.completed ? (prep.percent === null ? t(`postInstallation.${prep.message}`) : t('postInstallation.percent', { percent: prep.percent })) : handover ? t('postInstallation.moment') : ''
  return <main className="wcos-boot-surface wcos-post-installation" data-stage={stage} data-reduced-motion={reducedMotion}>
    {showLogo && <BootBranding oem={session.oem} dellLogoVariant={session.dellLogoVariant} />}
    {showRing && <WindowsLoadingRing reducedMotion={reducedMotion} />}
    <p className="wcos-post-installation-status" role="status">{message}</p>
    <button className="wcos-boot-reset" onClick={() => useSystemStore.getState().resetSystem()}>{t('postInstallation.reset')}</button>
  </main>
}
