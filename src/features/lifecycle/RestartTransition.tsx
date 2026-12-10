import { useEffect } from 'react'
import { useSystemStore } from '../../core/state/system.store'
import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import './RestartTransition.css'

export function RestartTransition() {
  const mode = useSystemStore(state => state.restartMode)
  const { reducedMotion } = useSystemEnvironment()
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const state = useSystemStore.getState()
      if (state.phase === 'restart') state.beginInstalledBoot()
    }, 500 + (mode === 'express' ? 500 : 2900))
    return () => window.clearTimeout(timer)
  }, [mode])
  return <div className="wcos-restart-overlay" data-reduced-motion={reducedMotion} aria-hidden="true" />
}
