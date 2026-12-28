import { useEffect, useState } from 'react'

import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from './desktop.store'

export function useShellClock() {
  const language = useSystemStore(state => state.preferences.displayLanguage)
  const region = useSystemStore(state => state.preferences.regionalFormat)
  const timeZone = useSystemStore(state => state.preferences.timeZone)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  function format(locale: string, options: Intl.DateTimeFormatOptions) {
    try {
      return new Intl.DateTimeFormat(locale, { ...options, timeZone })
    } catch {
      return new Intl.DateTimeFormat(locale, options)
    }
  }

  const time = format(region, { hour: 'numeric', minute: '2-digit' })
  const date = format(language, { weekday: 'long', month: 'long', day: 'numeric' }).format(now)

  return {
    time: time.format(now),
    /* The concept shows the hour alone, without a. m. or p. m. */
    clock: time.formatToParts(now)
      .filter(part => part.type !== 'dayPeriod')
      .map(part => part.value).join('').trim(),
    date: date.charAt(0).toLocaleUpperCase(language) + date.slice(1),
    shortDate: format(region, {
      day: 'numeric', year: 'numeric',
      month: region.startsWith('es') ? '2-digit' : 'numeric',
    }).format(now),
  }
}

/* The virtual network that the setup left connected. */
export function useShellNetwork() {
  const connection = useVirtualNetworkStore(state => state.connection)
  const networks = useVirtualNetworkStore(state => state.networks)
  const status = useVirtualNetworkStore(state => state.status)
  const busy = status === 'scanning' || status === 'connecting'

  async function join(id?: string) {
    const network = useVirtualNetworkStore.getState()
    const { toggles, toggle } = useDesktopStore.getState()
    if (toggles.airplane) toggle('airplane')
    if (!network.networks.length) await network.scanNetworks()
    const target = id ?? useVirtualNetworkStore.getState()
      .networks.find(item => item.available && item.interfaceType === 'wifi')?.id
    if (target) await useVirtualNetworkStore.getState().connect(target, true)
  }

  return {
    busy,
    connection,
    networks: networks.filter(item => item.available),
    name: networks.find(item => item.id === connection?.networkId)?.name ?? null,
    join: (id?: string) => { void join(id) },
    leave: () => useVirtualNetworkStore.getState().disconnect(),
    scan: () => { void useVirtualNetworkStore.getState().scanNetworks() },
  }
}
