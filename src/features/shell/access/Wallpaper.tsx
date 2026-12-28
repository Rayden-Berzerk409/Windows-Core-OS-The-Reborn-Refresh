import { shellAssets } from '../core/shell.assets'

/* Shows the whole artwork at the size of the concept. Windows of other
   proportions extend its edges instead of enlarging it. */
export function Wallpaper({ blurred = false }: { blurred?: boolean }) {
  const image = blurred ? shellAssets.blurredWallpaper : shellAssets.wallpaper
  return (
    <div className="x10-wallpaper" data-blurred={blurred} aria-hidden="true">
      <div style={{ backgroundImage: `url("${shellAssets.blurredWallpaper}")` }} />
      <div style={{ backgroundImage: `url("${image}")` }} />
    </div>
  )
}
