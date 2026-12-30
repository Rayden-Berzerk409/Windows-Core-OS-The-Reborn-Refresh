import { useTranslation } from 'react-i18next'
import { Add28Regular, Dismiss12Regular } from '@fluentui/react-icons'

import { jobProgress, mshellIds, mshellNames } from '../../core/mshell/mshell.policy'
import { useSystemStore } from '../../core/state/system.store'
import type { ShellId } from '../../core/types/system.types'
import { useDesktopStore } from '../shell/core/desktop.store'
import { shellIcon } from '../shell/core/shell.assets'
import { useViewport, windowBox } from '../shell/core/viewport'
import { appIcon } from '../shell/desktop/shell-apps'
import { useMShellUI } from './mshell.ui'
import { ShellArt } from './ShellArt'
import { useShellPicture } from './shell-pictures'

/* Windows 10X as it is right now, like the desktops of the task view. */
function DesktopMiniature() {
  const view = useViewport()
  const desktop = useShellPicture('windows-10x-desktop')
  const windows = useDesktopStore(state => state.windows)
  return (
    <div className="mshell-art mshell-mini" aria-hidden="true" style={{ backgroundImage: `url("${desktop}")` }}>
      {windows.filter(win => !win.minimized).toSorted((a, b) => a.z - b.z).map(win => {
        const box = windowBox(win, view)
        return <span key={win.id} style={{
          left: `${box.x / view.width * 100}%`, top: `${box.y / view.height * 100}%`,
          width: `${box.width / view.width * 100}%`, height: `${box.height / view.height * 100}%`,
        }}><img src={shellIcon(appIcon(win.app))} alt="" /></span>
      })}
    </div>
  )
}

/* Bottom of the task view: the shells, where Windows 11 has its desktops. */
export function ShellStrip({ locked = false }: { locked?: boolean }) {
  const { t } = useTranslation('desktop')
  const active = useSystemStore(state => state.activeShell)
  const shells = useSystemStore(state => state.shells)
  const job = useSystemStore(state => state.mshellJob)
  const hidden = useSystemStore(state => state.mshellHidden)
  const notices = useSystemStore(state => state.mshellNotices)
  const { ask, close, open } = useMShellUI.getState()
  const listed = mshellIds.filter(id => id === active || job?.target === id || (shells[id] === 'ready' && !hidden.includes(id)))

  function pick(id: ShellId) {
    if (id === active) close()
    else if (id === job?.target) open('store')
    else ask(id)
  }

  return (
    <section className="mshell-strip" aria-label={t('mshell.title')} onClick={event => event.stopPropagation()}>
      <h2>{t('mshell.title')}</h2>
      <div className="mshell-tiles">
        {listed.map(id => {
          const working = job?.target === id
          const percent = working ? Math.floor(jobProgress(job) * 100) : 0
          const state = t(id === active ? 'mshell.state.active' : working ? 'mshell.state.working' : 'mshell.state.ready', { percent })
          return (
            <div key={id} className="mshell-tile" data-active={id === active}>
              <button type="button" className="mshell-tile-pick" aria-label={`${mshellNames[id]}. ${state}`} onClick={() => pick(id)}>
                <span className="mshell-tile-name">{mshellNames[id]}
                  {notices.includes(id) && <em>{t('mshell.state.new')}</em>}</span>
                <span className="mshell-tile-view">
                  {id === 'windows-10x' && !locked ? <DesktopMiniature /> : <ShellArt shell={id} />}
                  {working && <span className="mshell-tile-work"><span>{state}</span><i><b style={{ width: `${percent}%` }} /></i></span>}
                </span>
              </button>
              {id !== active && !working && <button type="button" className="mshell-tile-close"
                aria-label={t('mshell.hide', { shell: mshellNames[id] })} title={t('mshell.hide', { shell: mshellNames[id] })}
                onClick={() => useSystemStore.getState().showMShell(id, false)}><Dismiss12Regular /></button>}
            </div>
          )
        })}
        <div className="mshell-tile">
          <button type="button" className="mshell-tile-pick" onClick={() => open('store')}>
            <span className="mshell-tile-name">{t('mshell.newShell')}</span>
            <span className="mshell-tile-view mshell-tile-new"><Add28Regular /></span>
          </button>
        </div>
      </div>
    </section>
  )
}
