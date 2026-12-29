import { arubaWallpaper } from '../core/aruba.assets'
import { useArubaStore } from '../core/aruba.store'

export function Backdrop({ blurred = false }: { blurred?: boolean }) {
  const id = useArubaStore(state => state.wallpaper)
  return <div className="aruba-backdrop" aria-hidden="true"
    style={{ backgroundImage: `url("${arubaWallpaper(id, blurred ? '-blurred' : '')}")` }} />
}
