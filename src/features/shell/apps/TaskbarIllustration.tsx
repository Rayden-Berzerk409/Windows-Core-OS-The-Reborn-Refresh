import { WindowMultiple24Filled } from '@fluentui/react-icons'

import type { PopularSiteId } from '../core/catalog'
import { shellAssets, shellIcon } from '../core/shell.assets'
import { pinnedApps } from '../desktop/shell-apps'
import { StartLogo } from '../desktop/StartLogo'

/* The taskbar of this shell, with the place where the next site is pinned. */
export function TaskbarIllustration({ site }: { site?: PopularSiteId }) {
  return (
    <div className="x10-gs-taskbar" aria-hidden="true">
      <div style={{ backgroundImage: `url("${shellAssets.wallpaper}")` }}><div className="x10-gs-browser"><i /></div></div>
      <div className="x10-gs-bar">
        <StartLogo active={false} />
        {pinnedApps.map(id => <img key={id} src={shellIcon(id)} alt="" draggable={false} />)}
        <span>
          <svg viewBox="0 0 38 56"><path d="M19 2V53M2 36.500 19 53 36 36.500" /></svg>
          {site && <img key={site} src={shellIcon(site)} alt="" draggable={false} />}
        </span>
        <WindowMultiple24Filled />
      </div>
    </div>
  )
}
