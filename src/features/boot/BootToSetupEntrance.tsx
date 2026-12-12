import { useEffect, useState, type ReactNode } from 'react'
import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'
import { setupAssets } from '../../assets/setup.assets'
import './BootToSetupEntrance.css'

export function BootToSetupEntrance({ children, restarting }: {
  children: ReactNode
  restarting: boolean
}) {
  const { reducedMotion } = useSystemEnvironment()
  const quality = useSystemStore(state => state.preferences.graphicsQuality)
  const [stage, setStage] = useState<'preparing' | 'animating' | 'ready'>(
    restarting ? 'ready' : 'preparing',
  )
  useEffect(() => {
    if (stage !== 'preparing' || restarting) return
    let cancelled = false
    let first = 0
    let second = 0
    const image = new Image()
    image.src = setupAssets.wallpapers[quality]
    const prepare = async () => {
      await image.decode().catch(() => undefined)
      if (cancelled) return
      first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => {
          if (!cancelled) setStage('animating')
        })
      })
    }
    void prepare()
    return () => {
      cancelled = true
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [stage, restarting, quality])
  useEffect(() => {
    if (stage !== 'animating' || !reducedMotion) return
    const timer = window.setTimeout(() => setStage('ready'), 1819)
    return () => window.clearTimeout(timer)
  }, [stage, reducedMotion])
  return <div
    className={!restarting && stage !== 'ready' ? 'wcos-setup-entrance' : undefined}
    data-stage={stage}
    data-reduced-motion={reducedMotion}
    inert={stage !== 'ready' || restarting}
    onAnimationEnd={event => {
      if (event.animationName === 'wcos-setup-content-reveal' && stage === 'animating' && !reducedMotion) setStage('ready')
    }}
    style={{ display: 'contents' }}
  >{children}</div>
}
