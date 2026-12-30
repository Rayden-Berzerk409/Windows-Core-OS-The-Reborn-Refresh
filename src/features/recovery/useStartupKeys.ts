import { useEffect } from 'react'

import { oemKeys } from '../../core/boot/oem.keys'
import { useSystemStore } from '../../core/state/system.store'

/* As long as a real power button. */
const HOLD = 4000

/* The keys of the computer while it starts. Nothing on the screen names them,
   apart from the line that some makers show: the README of the project does. */
export function useStartupKeys() {
  const starting = useSystemStore(state => state.phase === 'shell-startup')
  const media = useSystemStore(state => state.phase === 'boot' && state.bootSession?.context === 'installation-media')
  const recovery = useSystemStore(state => state.phase === 'recovery' && state.powerOn !== null)
  const oem = useSystemStore(state => state.preferences.oemProfile)
  const active = starting || media || recovery

  useEffect(() => {
    if (!active) return
    const keys = oemKeys[oem]
    const { enterRecovery, openFirmware, forcePowerOff } = useSystemStore.getState()
    let hold = 0
    function down(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey) return
      const { key } = event
      const act = key === 'F8' && !recovery ? () => enterRecovery('f8')
        : key === keys.interrupt ? () => openFirmware(undefined, 'interrupt')
        : keys.boot.includes(key) ? () => openFirmware()
        : keys.setup.includes(key) ? () => openFirmware(undefined, 'setup')
        : key === keys.recovery && !recovery ? () => enterRecovery('partition') : null
      if (act) { event.preventDefault(); if (!event.repeat) act() }
      else if (starting && key.toLowerCase() === 'p' && !event.repeat) {
        window.clearTimeout(hold)
        hold = window.setTimeout(forcePowerOff, HOLD)
      }
    }
    function up() { window.clearTimeout(hold) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', up)
    return () => {
      up()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', up)
    }
  }, [active, oem, recovery, starting])
}
