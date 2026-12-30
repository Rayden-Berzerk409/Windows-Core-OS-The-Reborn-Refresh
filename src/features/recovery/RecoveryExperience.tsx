import { useEffect } from 'react'

import { useVirtualNetworkStore } from '../../core/network'
import { useRecoveryStore } from './core/recovery.store'
import { isExpress } from './core/recovery.hooks'
import { RecoveryDesktop } from './env/RecoveryDesktop'
import { RecoveryBoot } from './RecoveryBoot'

const TICK = 200

export function RecoveryExperience() {
  const booted = useRecoveryStore(state => state.booted)
  const downloading = useRecoveryStore(state => state.downloads.some(item => !item.paused))

  // The downloads go on while their window is closed.
  useEffect(() => {
    if (!downloading) return
    const timer = window.setInterval(() => {
      if (useVirtualNetworkStore.getState().connection?.internetAvailable) useRecoveryStore.getState().tick((isExpress() ? 900 : 260) * TICK / 1000)
    }, TICK)
    return () => window.clearInterval(timer)
  }, [downloading])

  return booted ? <RecoveryDesktop /> : <RecoveryBoot />
}
