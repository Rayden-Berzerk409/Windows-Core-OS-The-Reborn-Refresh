import { useMemo } from 'react'

import { useSystemStore } from '../../../core/state/system.store'
import { DevicePortal } from '../../device-portal/DevicePortal'
import { localLink } from '../../device-portal/portal.host'
import { EdgeBrowser, type LocalSite } from '../../shell/apps/EdgeApp'
import { kioskWallpaper } from '../core/kiosk.assets'
import { useDeviceAddress } from '../core/kiosk.hooks'
import { useKioskStore } from '../core/kiosk.store'

export function KioskEdge() {
  const wallpaper = kioskWallpaper(useKioskStore(state => state.wallpaper))
  const request = useKioskStore(state => state.request)
  const name = useSystemStore(state => state.deviceName)
  const { ip, port } = useDeviceAddress()
  const { close, show } = useKioskStore.getState()

  /* The device answers its own address, even without a connection. */
  const site = useMemo<LocalSite>(() => ({
    match: value => {
      const [, host, asked] = value.trim().match(/^(?:http:\/\/)?([\w.-]+):(\d{2,5})(?:[/#].*)?$/i) ?? []
      if (!host || Number(asked) !== port) return null
      const own = ['localhost', '127.0.0.1', name?.toLowerCase(), ip].includes(host.toLowerCase())
      return own ? `http://${host}:${port}` : null
    },
    title: 'Device Portal',
    page: <DevicePortal link={localLink} embedded />,
  }), [ip, name, port])

  return <EdgeBrowser key={request?.id ?? 'edge'} address={request?.value} wallpaper={wallpaper} site={site} onClose={() => close('edge')} onNetwork={() => show('settings')}
    frame={(tabs, page) => <><header className="ki-tabs">{tabs}</header>{page}</>} />
}
