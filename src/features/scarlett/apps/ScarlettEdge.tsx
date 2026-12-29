import { EdgeBrowser } from '../../shell/apps/EdgeApp'
import { background } from '../core/scarlett.catalog'
import { useScarlettStore } from '../core/scarlett.store'

export function ScarlettEdge({ address }: { address: string }) {
  const wallpaper = background(useScarlettStore(state => state.background))
  const { back, go } = useScarlettStore.getState()
  return <EdgeBrowser address={address || undefined} wallpaper={wallpaper} onClose={back}
    onNetwork={() => go('settings', 'network')} frame={(tabs, page) => <div className="sc-edge"><header>{tabs}</header>{page}</div>} />
}
