import { useEffect, useState } from 'react'
import type { BootSession } from '../../core/boot/boot.types'
import { getInstallationBootProgress } from '../../core/boot/boot-timeline'
import { useSystemStore } from '../../core/state/system.store'
export function useBootLifecycle(session: BootSession) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (session.context !== 'installation-media') return
    const start = performance.now()
    let timer: number | undefined
    let cancelled = false
    function schedule(now: number) {
      if (cancelled) return
      const state = useSystemStore.getState()
      if (state.phase !== 'boot' || state.bootSession !== session) return
      const progress = getInstallationBootProgress(session.mode, now)
      if (progress.stage === 'setup-transition') { state.completeInstallationBoot(session); return }
      timer = window.setTimeout(() => {
        const elapsed = performance.now() - start
        setElapsed(elapsed)
        schedule(elapsed)
      }, Math.max(1, Math.ceil(progress.nextBoundaryMs! - now)))
    }
    schedule(0)
    return () => { cancelled = true; if (timer !== undefined) window.clearTimeout(timer) }
  }, [session])
  return getInstallationBootProgress(session.mode, elapsed)
}
