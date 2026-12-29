import { EdgeBrowser } from '../../shell/apps/EdgeApp'
import { placePicture } from '../core/oasis.assets'
import { useOasisStore, type Slate as SlateData } from '../core/oasis.store'
import { openApp } from '../core/open'
import { Slate } from '../home/Slate'

export function OasisEdge({ slate, front }: { slate: SlateData; front: boolean }) {
  const request = useOasisStore(state => state.request)
  const space = useOasisStore(state => state.space)
  return <EdgeBrowser key={request?.id ?? 'edge'} address={request?.value} wallpaper={placePicture(space === 'camera' ? 'loft' : space, '-blurred')}
    onClose={() => useOasisStore.getState().close('edge')} onNetwork={() => openApp('settings', { page: 'system' })}
    frame={(tabs, page) => <Slate slate={slate} front={front} tabs={tabs}>{page}</Slate>} />
}
