import { useTranslation } from 'react-i18next'
import { WindowMultiple24Filled } from '@fluentui/react-icons'

import { popularSites } from '../core/catalog'
import { useDesktopStore } from '../core/desktop.store'
import { shellIcon } from '../core/shell.assets'
import { useShellClock } from '../core/shell.hooks'
import { appIcon, pinnedApps, startApps } from './shell-apps'
import { StartLogo } from './StartLogo'

export type ShellPanel = 'start' | 'quick' | 'overview'

export function Taskbar({ panel, onPanel, onStartContext }: {
  panel: ShellPanel | null
  onStartContext: (left: number) => void
  onPanel: (panel: ShellPanel | null) => void
}) {
  const { t } = useTranslation('desktop')
  const { clock, time, shortDate } = useShellClock()
  const windows = useDesktopStore(state => state.windows)
  const pinnedSites = useDesktopStore(state => state.pinnedSites)
  const { open, focus, change, announce } = useDesktopStore.getState()
  const active = windows.filter(item => !item.minimized).toSorted((a, b) => b.z - a.z)[0]
  const running = [...new Set(windows.map(item => appIcon(item.app)))]
    .filter(id => !pinnedApps.some(pinned => pinned === id))

  function press(id: string) {
    onPanel(null)
    const own = windows.filter(item => appIcon(item.app) === id).toSorted((a, b) => b.z - a.z)
    if (!own.length) {
      const app = startApps.find(item => item.id === id)
      if (app?.opens) open(app.opens)
      else announce(id)
    } else if (own.length > 1 && active && own.includes(active)) {
      // Repeated clicks go through the windows of the same app.
      focus(own[own.length - 1].id)
    } else if (own[0].id === active?.id) {
      change(own[0].id, { minimized: true })
    } else {
      focus(own[0].id)
    }
  }

  const toggle = (next: ShellPanel) => onPanel(panel === next ? null : next)

  return (
    <nav className="x10-taskbar" aria-label={t('taskbar.label')}>
      <div className="x10-taskbar-apps">
        <button type="button" className="x10-taskbar-start" aria-label={t('taskbar.start')} title={t('taskbar.start')}
          aria-expanded={panel === 'start'} onClick={() => toggle('start')}
          onContextMenu={event => {
            event.preventDefault()
            onStartContext(event.currentTarget.getBoundingClientRect().left)
          }}>
          <StartLogo active={panel === 'start'} />
        </button>
        {[...pinnedApps, ...running].map(id => {
          const own = windows.filter(item => appIcon(item.app) === id)
          return (
            <button key={id} type="button" data-app={id} aria-label={t(`apps.${id}`)} title={t(`apps.${id}`)}
              data-running={own.length > 0} data-active={!!active && own.includes(active)}
              onClick={() => press(id)}>
              <img src={shellIcon(id)} alt="" draggable={false} />
            </button>
          )
        })}
        {pinnedSites.map(id => {
          const site = popularSites.find(item => item.id === id)
          return site && <button key={`site-${id}`} type="button" className="x10-taskbar-site"
            aria-label={site.name} title={site.name} onClick={() => { onPanel(null); open('edge', site.url) }}>
            <img src={shellIcon(id)} alt="" draggable={false} />
          </button>
        })}
        <button type="button" className="x10-taskbar-overview" aria-label={t('taskbar.overview')} title={t('taskbar.overview')}
          aria-expanded={panel === 'overview'} onClick={() => toggle('overview')}><WindowMultiple24Filled /></button>
      </div>
      <button type="button" className="x10-taskbar-clock" aria-label={`${t('taskbar.status')}: ${time}, ${shortDate}`}
        aria-expanded={panel === 'quick'} onClick={() => toggle('quick')}>
        <span>{clock}</span><span>{shortDate}</span>
      </button>
    </nav>
  )
}
