import { useEffect, useState } from 'react'
import { getInstallationProgress } from '../../../../core/installation/installation-progress'
import type { ExperienceMode } from '../../../../core/types/system.types'

export function useInstallationProgress(active: boolean, mode: ExperienceMode) {
  const [session, setSession] = useState(() => ({ active, mode }))
  const [elapsed, setElapsed] = useState(0)

  // Capture the mode at entry; preferences cannot restart an installation.
  if (session.active !== active) {
    setSession({ active, mode })
    setElapsed(0)
  }

  useEffect(() => {
    if (!session.active) return
    const start = performance.now()
    let timer: number | undefined
    let cancelled = false
    function schedule(now: number) {
      if (cancelled) return
      const snapshot = getInstallationProgress(session.mode, now)
      if (snapshot.nextBoundaryMs !== null) {
        timer = window.setTimeout(() => {
          if (cancelled) return
          const elapsed = performance.now() - start
          setElapsed(elapsed)
          schedule(elapsed)
        }, Math.max(1, Math.ceil(snapshot.nextBoundaryMs - now)))
      }
    }
    schedule(0)
    return () => {
      cancelled = true
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [session])

  return getInstallationProgress(session.mode, session.active === active ? elapsed : 0)
}
