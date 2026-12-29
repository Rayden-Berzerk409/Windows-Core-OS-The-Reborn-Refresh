import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowClockwise20Regular, Desktop20Regular, Dismiss16Regular, Folder20Regular, Info20Regular,
  PaintBrush20Regular, Settings20Regular, WindowPlay20Regular,
} from '@fluentui/react-icons'

import { ShellNotices } from '../../mshell/ShellNotices'
import { ShellStrip } from '../../mshell/ShellStrip'
import { useMShellUI } from '../../mshell/mshell.ui'
import { Wallpaper } from '../access/Wallpaper'
import { useDesktopStore } from '../core/desktop.store'
import type { ShellAppId, ShellWindow } from '../core/desktop.types'
import { shellIcon } from '../core/shell.assets'
import { useViewport, windowBox, type ShellViewport } from '../core/viewport'
import { AppWindow, type Overview } from './AppWindow'
import { PowerDialog } from './PowerDialog'
import { Presence } from './Presence'
import { QuickPanel } from './QuickPanel'
import { appIcon } from './shell-apps'
import { StartMenu } from './StartMenu'
import { Taskbar, type ShellPanel } from './Taskbar'

interface Card extends Overview { left: number; top: number; width: number; height: number }

/* Task view of Windows 11: the real windows, reduced, in justified rows. Each
   one hangs from a header with its icon and its name. */
function arrange(windows: readonly ShellWindow[], view: ShellViewport): ReadonlyMap<string, Card> {
  const { unit } = view
  const gap = 34 * unit
  const head = 44 * unit
  const area = { top: 34 * unit, width: view.width * .9, height: view.height - view.bar - 330 * unit }
  const boxes = windows.map(win => windowBox(win, view))

  // As many rows as leave the windows largest.
  let best = { height: 0, rows: [] as number[][] }
  for (let count = 1; count <= windows.length; count += 1) {
    const size = Math.ceil(windows.length / count)
    const rows = Array.from({ length: Math.ceil(windows.length / size) }, (_, row) =>
      boxes.map((_box, index) => index).slice(row * size, (row + 1) * size))
    const height = Math.min(470 * unit, (area.height - gap * (rows.length - 1)) / rows.length - head,
      ...rows.map(row => (area.width - gap * (row.length - 1)) /
        row.reduce((sum, index) => sum + boxes[index].width / boxes[index].height, 0)))
    if (height > best.height) best = { height, rows }
  }

  const cards = new Map<string, Card>()
  const block = best.rows.length * (best.height + head + gap) - gap
  best.rows.forEach((row, line) => {
    const sizes = row.map(index => {
      const scale = Math.min(.85, best.height / boxes[index].height)
      return { index, scale, width: Math.max(150 * unit, boxes[index].width * scale), height: boxes[index].height * scale }
    })
    let left = (view.width - sizes.reduce((sum, item) => sum + item.width + gap, -gap)) / 2
    const top = area.top + (area.height - block) / 2 + line * (best.height + head + gap)
    for (const { index, scale, width, height } of sizes) {
      const box = boxes[index]
      const y = top + (best.height - height) / 2
      // Transforms grow from the centre of the window.
      cards.set(windows[index].id, {
        scale, left, top: y, width, height: height + head,
        x: left + width / 2 - box.x - box.width / 2,
        y: y + head + height / 2 - box.y - box.height / 2,
      })
      left += width + gap
    }
  })
  return cards
}

export function Desktop({ active }: { active: boolean }) {
  const { t } = useTranslation('desktop')
  const view = useViewport()
  const windows = useDesktopStore(state => state.windows)
  const snapPreview = useDesktopStore(state => state.snapPreview)
  const notice = useDesktopStore(state => state.notice)
  const confirming = useDesktopStore(state => state.confirming)
  const { focus, open, update } = useDesktopStore.getState()
  const [opened, setPanel] = useState<ShellPanel | null>(null)
  const surface = useMShellUI(state => state.view)
  const ui = useMShellUI.getState()
  // The task view also holds the shells, so Morphable Shell opens it.
  const panel = active && surface === 'overview' ? 'overview' : opened
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  /* Right click on Start, where Windows also keeps Run. */
  const [startMenu, setStartMenu] = useState<number | null>(null)
  const close = () => { setPanel(null); if (panel === 'overview') ui.close() }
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
          {windows.map(win => {
            const card = overview?.get(win.id)
            return card && <div key={win.id} className="x10-overview-card"
              style={{ left: card.left, top: card.top, width: card.width, height: card.height }}
              onClick={() => focus(win.id)}>
              <img src={shellIcon(appIcon(win.app))} alt="" /><span>{t(`apps.${win.app}`)}</span>
              <button type="button" aria-label={`${t('window.close')}: ${t(`apps.${win.app}`)}`} title={t('window.close')}
                onClick={event => { event.stopPropagation(); useDesktopStore.getState().close(win.id) }}><Dismiss16Regular /></button>
            </div>
          })}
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
        <Presence show={panel === 'overview'}><ShellStrip /></Presence>
        {active && !confirming && <ShellNotices aside={panel === 'quick'} onSettings={() => { close(); open('settings', 'experiences') }} />}
        {notice && <aside key={notice.id} className="x10-notice" role="status">
          <img src={shellIcon(notice.app)} alt="" />
          <div><strong>{t(`apps.${notice.app}`)}</strong><p>{t('desktop.soon')}</p></div>
        </aside>}
        <Taskbar panel={panel} onPanel={next => { closeMenus(); close(); if (next === 'overview') ui.open('overview'); else setPanel(next) }}
          onStartContext={left => { setPanel(null); setMenu(null); setStartMenu(left) }} />
      </div>
      {confirming && <PowerDialog action={confirming} onLeave={close} />}
    </div>
  )
}
