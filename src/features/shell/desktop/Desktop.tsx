import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowClockwise20Regular, Desktop20Regular, Folder20Regular, Info20Regular,
  PaintBrush20Regular, Settings20Regular, WindowPlay20Regular,
} from '@fluentui/react-icons'

import { Wallpaper } from '../access/Wallpaper'
import { useDesktopStore } from '../core/desktop.store'
import type { ShellAppId, ShellWindow } from '../core/desktop.types'
import { shellIcon } from '../core/shell.assets'
import { useViewport, windowBox, type ShellViewport } from '../core/viewport'
import { AppWindow, type Overview } from './AppWindow'
import { PowerDialog } from './PowerDialog'
import { Presence } from './Presence'
import { QuickPanel } from './QuickPanel'
import { StartMenu } from './StartMenu'
import { Taskbar, type ShellPanel } from './Taskbar'

/* Places the real windows, reduced, in a centred grid. */
function arrange(windows: readonly ShellWindow[], view: ShellViewport): ReadonlyMap<string, Overview> {
  const columns = Math.ceil(Math.sqrt(windows.length))
  const rows = Math.ceil(windows.length / columns)
  const area = { width: view.width * .86, height: (view.height - view.bar) * .8 }
  const gap = 36 * view.unit
  const cell = { width: area.width / columns - gap, height: area.height / rows - gap }

  return new Map(windows.map((win, index) => {
    const row = Math.floor(index / columns)
    const inRow = Math.min(columns, windows.length - row * columns)
    const full = view.height - view.bar
    const box = windowBox(win, view)
    const scale = Math.min(.8, cell.width / box.width, cell.height / box.height)
    const x = view.width / 2 + (index % columns - (inRow - 1) / 2) * (cell.width + gap)
    const y = full / 2 + (row - (rows - 1) / 2) * (cell.height + gap)
    return [win.id, {
      scale, x: x - box.width / 2 - box.x, y: y - box.height / 2 - box.y,
    }]
  }))
}

export function Desktop({ active }: { active: boolean }) {
  const { t } = useTranslation('desktop')
  const view = useViewport()
  const windows = useDesktopStore(state => state.windows)
  const snapPreview = useDesktopStore(state => state.snapPreview)
  const notice = useDesktopStore(state => state.notice)
  const confirming = useDesktopStore(state => state.confirming)
  const { focus, open, update } = useDesktopStore.getState()
  const [panel, setPanel] = useState<ShellPanel | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  /* Right click on Start, where Windows also keeps Run. */
  const [startMenu, setStartMenu] = useState<number | null>(null)
  const close = () => setPanel(null)
  const closeMenus = () => { setMenu(null); setStartMenu(null) }
  const pick = (app: ShellAppId, param?: string) => { closeMenus(); open(app, param) }
  /* Closed windows stay until their closing movement ends. */
  const [known, setKnown] = useState(windows)
  const [closing, setClosing] = useState<readonly ShellWindow[]>([])
  if (known !== windows) {
    setKnown(windows)
    const gone = known.filter(item => !windows.some(win => win.id === item.id))
    if (gone.length) setClosing([...closing, ...gone])
  }
  const order = (win: ShellWindow) => Number(win.id.slice(win.id.lastIndexOf('-') + 1))
  // In a fixed order: moving an embedded page in the document reloads it.
  const drawn = [...windows, ...closing].sort((a, b) => order(a) - order(b))
  const overview = panel === 'overview' && windows.length ? arrange(windows, view) : null
  const front = windows.filter(item => !item.minimized)
    .reduce<ShellWindow | null>((best, item) => !best || item.z > best.z ? item : best, null)

  useEffect(() => {
    if (!active) return
    function key(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setPanel(null)
      setMenu(null)
      setStartMenu(null)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [active])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => update({ notice: null }), 4200)
    return () => window.clearTimeout(timer)
  }, [notice, update])

  return (
    <div className="x10-desktop" data-dialog={!!confirming}>
      <div className="x10-desktop-scene" inert={!!confirming}>
        <div className="x10-desktop-surface"
          onPointerDown={() => { setPanel(null); closeMenus() }}
          onContextMenu={event => {
            event.preventDefault()
            setMenu({ x: Math.min(event.clientX, view.width - 260), y: Math.min(event.clientY, view.height - view.bar - 150) })
          }}><Wallpaper /></div>
        {panel === 'overview' && <div className="x10-overview" onClick={close}>
          {!windows.length && <p>{t('taskbar.noWindows')}</p>}
        </div>}
        <div className="x10-windows" onPointerDown={() => {
          if (panel !== 'overview') setPanel(null)
          closeMenus()
        }}>
          {drawn.map(win => (
            <AppWindow key={win.id} window={win} active={win.id === front?.id}
              overview={overview?.get(win.id) ?? null} closing={closing.includes(win)}
              onClosed={() => setClosing(list => list.filter(item => item.id !== win.id))}
              onPick={() => { focus(win.id); close() }} />
          ))}
          {snapPreview && <div className="x10-snap-preview" data-snap={snapPreview} />}
        </div>
        {menu && <div className="x10-context" role="menu" style={{ left: menu.x, top: menu.y }}>
          <button type="button" role="menuitem" onClick={() => setMenu(null)}><ArrowClockwise20Regular />{t('desktop.refresh')}</button>
          <button type="button" role="menuitem" onClick={() => pick('settings', 'display')}><Desktop20Regular />{t('desktop.display')}</button>
          <button type="button" role="menuitem" onClick={() => pick('settings', 'personalization')}><PaintBrush20Regular />{t('desktop.personalize')}</button>
        </div>}
        {startMenu !== null && <div className="x10-context" role="menu" style={{ left: Math.min(startMenu, view.width - 260), bottom: view.bar + 10 }}>
          <button type="button" role="menuitem" onClick={() => pick('settings', 'about')}><Info20Regular />{t('taskbar.system')}</button>
          <button type="button" role="menuitem" onClick={() => pick('settings')}><Settings20Regular />{t('apps.settings')}</button>
          <button type="button" role="menuitem" onClick={() => pick('explorer')}><Folder20Regular />{t('apps.explorer')}</button>
          <button type="button" role="menuitem" onClick={() => pick('run')}><WindowPlay20Regular />{t('apps.run')}</button>
        </div>}
        <Presence show={panel === 'start'}><StartMenu onClose={close} /></Presence>
        <Presence show={panel === 'quick'}><QuickPanel onClose={close} /></Presence>
        {notice && <aside key={notice.id} className="x10-notice" role="status">
          <img src={shellIcon(notice.app)} alt="" />
          <div><strong>{t(`apps.${notice.app}`)}</strong><p>{t('desktop.soon')}</p></div>
        </aside>}
        <Taskbar panel={panel} onPanel={next => { closeMenus(); setPanel(next) }}
          onStartContext={left => { setPanel(null); setMenu(null); setStartMenu(left) }} />
      </div>
      {confirming && <PowerDialog action={confirming} onLeave={close} />}
    </div>
  )
}
