import { useEffect, useState } from 'react'

import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'
import { servePortal } from '../../device-portal/portal.host'
import { useKioskStore } from './kiosk.store'

/* The heart of the board: its measures, its updates and its light. */
export function useDevicePulse(alive: boolean) {
  useEffect(() => {
    if (!alive) return
    const { tick, advanceUpdate } = useKioskStore.getState()
    tick()
    const measures = window.setInterval(tick, 1000)
    const updates = window.setInterval(() => advanceUpdate(250), 250)
    return () => { window.clearInterval(measures); window.clearInterval(updates) }
  }, [alive])

  useEffect(() => alive ? servePortal() : undefined, [alive])
}

export function useDeviceAddress() {
  const address = useKioskStore(state => state.address)
  const connected = useVirtualNetworkStore(state => state.connection !== null)
  return connected ? address : { ...address, ip: null }
}

export function useUptime(): string {
  const bootedAt = useKioskStore(state => state.bootedAt)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return duration(now - bootedAt)
}

export function duration(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000))
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
}

export function useKioskDates() {
  const { displayLanguage, regionalFormat, timeZone } = useSystemStore(state => state.preferences)
  function make(locale: string, options: Intl.DateTimeFormatOptions) {
    try { return new Intl.DateTimeFormat(locale, { ...options, timeZone }) } catch { return new Intl.DateTimeFormat(locale, options) }
  }
  return {
    moment: (value: number) => make(displayLanguage, { dateStyle: 'medium', timeStyle: 'short' }).format(value),
    hour: (value: number) => make(regionalFormat, { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(value),
  }
}
