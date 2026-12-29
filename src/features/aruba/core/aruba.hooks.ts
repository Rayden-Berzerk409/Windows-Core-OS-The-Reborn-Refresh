import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'

const HALF_HOUR = 30 * 60_000

export interface Meeting {
  readonly id: 'daily' | 'design' | 'quarter'
  readonly from: number
  readonly to: number
  readonly host: string
}

/* Fictional agenda that always has something coming up. */
export function agendaAt(now: number): readonly Meeting[] {
  const next = Math.ceil((now + 60_000) / HALF_HOUR) * HALF_HOUR
  return [
    { id: 'daily', from: next, to: next + HALF_HOUR, host: 'Aura Medina' },
    { id: 'design', from: next + 2 * HALF_HOUR, to: next + 4 * HALF_HOUR, host: 'Lin Park' },
    { id: 'quarter', from: next + 5 * HALF_HOUR, to: next + 7 * HALF_HOUR, host: 'Tomás Rey' },
  ]
}

export function useNow(interval = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(timer)
  }, [interval])
  return now
}

export function useAgenda() {
  const now = useNow(15_000)
  return { now, meetings: agendaAt(now) }
}

/* Meetings, presentations and projections go on without touching the screen. */
let awake = 0
export const isKeptAwake = () => awake > 0
export function useKeepAwake(active: boolean) {
  useEffect(() => {
    if (!active) return
    awake++
    return () => { awake-- }
  }, [active])
}

/* Dates and times with the region and zone chosen in the OOBE. */
export function useFormat() {
  const { t } = useTranslation('aruba')
  const { displayLanguage, regionalFormat, timeZone } = useSystemStore(state => state.preferences)

  function make(locale: string, options: Intl.DateTimeFormatOptions) {
    try { return new Intl.DateTimeFormat(locale, { ...options, timeZone }) } catch { return new Intl.DateTimeFormat(locale, options) }
  }

  const time = make(regionalFormat, { hour: 'numeric', minute: '2-digit' })
  return {
    time: (value: number) => time.format(value),
    range: (from: number, to: number) => `${time.format(from)} - ${time.format(to)}`,
    seconds: (value: number) => make(regionalFormat, { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(value),
    date: (value: number) => make(displayLanguage, { weekday: 'long', day: 'numeric', month: 'long' }).format(value),
    month: (value: Date) => new Intl.DateTimeFormat(displayLanguage, { month: 'long', year: 'numeric' }).format(value),
    weekday: (value: Date) => new Intl.DateTimeFormat(displayLanguage, { weekday: 'short' }).format(value).slice(0, 2),
    ago: (value: number) => Date.now() - value < 60_000 ? t('files.now') : time.format(value),
  }
}

/* OneDrive needs a Microsoft or work account and a connection. */
export function useCloud() {
  const kind = useSystemStore(state => state.userAccount?.kind)
  const online = useVirtualNetworkStore(state => !!state.connection?.internetAvailable)
  const local = kind === 'local'
  return { local, online, available: !local && online }
}
