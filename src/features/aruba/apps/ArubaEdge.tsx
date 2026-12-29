import { EdgeBrowser } from '../../shell/apps/EdgeApp'
import { arubaWallpaper } from '../core/aruba.assets'
import { useArubaStore, type ArubaWindow } from '../core/aruba.store'
import { Frame } from '../desktop/Frame'

export function ArubaEdge({ request }: { request: ArubaWindow['request'] }) {
  const wallpaper = arubaWallpaper(useArubaStore(state => state.wallpaper))
  const { close, update } = useArubaStore.getState()
  return <EdgeBrowser address={request?.value} wallpaper={wallpaper} onClose={() => close('edge')}
    onNetwork={() => update({ panel: 'quick' })} frame={(tabs, page) => <Frame app="edge" title={tabs}>{page}</Frame>} />
}
