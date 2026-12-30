import { useCallback, useEffect, useRef, useState } from 'react'

import { useSystemStore } from '../../../core/state/system.store'
import type { ShellId } from '../../../core/types/system.types'

export const isExpress = () => useSystemStore.getState().preferences.experienceMode === 'express'

export interface Job { readonly step: number; readonly progress: number }

/* A task with several steps. It stops when its window closes. */
export function useJob() {
  const [job, setJob] = useState<Job | null>(null)
  const timer = useRef(0)
  const stop = useCallback(() => { window.clearInterval(timer.current); setJob(null) }, [])
  useEffect(() => () => window.clearInterval(timer.current), [])

  /* `check` may end the task at the end of a step. */
  const run = useCallback((seconds: readonly number[], done: () => void, check?: (step: number) => boolean) => {
    window.clearInterval(timer.current)
    const speed = isExpress() ? .35 : 1
    let step = 0
    let begun = performance.now()
    setJob({ step, progress: 0 })
    timer.current = window.setInterval(() => {
      const part = (performance.now() - begun) / (seconds[step] * 1000 * speed)
      if (part < 1) { setJob({ step, progress: (step + part) / seconds.length }); return }
      if (check?.(step)) { window.clearInterval(timer.current); setJob(null); return }
      step += 1
      begun = performance.now()
      if (step < seconds.length) { setJob({ step, progress: step / seconds.length }); return }
      window.clearInterval(timer.current)
      setJob(null)
      done()
    }, 100)
  }, [])

  return { job, run, stop }
}

/* The shells of the installation, the one in use first. */
export function useInstalledShells(): readonly ShellId[] {
  const shells = useSystemStore(state => state.shells)
  const session = useSystemStore(state => state.installedShellSession?.shell)
  if (!session) return []
  return [session, ...(Object.keys(shells) as ShellId[]).filter(id => id !== session && shells[id] === 'ready')]
}

export function formatSize(megabytes: number, locale: string): string {
  const large = megabytes >= 1000
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: large ? 2 : 0 }).format(large ? megabytes / 1000 : megabytes)} ${large ? 'GB' : 'MB'}`
}
