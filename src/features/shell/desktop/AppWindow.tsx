import { useRef, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { EdgeApp } from '../apps/EdgeApp'
import { ExplorerApp } from '../apps/ExplorerApp'
import { GetStartedApp } from '../apps/GetStartedApp'
import { NoteWindow, NotesApp } from '../apps/NotesApp'
import { RunApp, RunErrorApp } from '../apps/RunApp'
import { SettingsApp } from '../apps/SettingsApp'
import { WinverApp } from '../apps/WinverApp'
import { useSystemEnvironment } from '../../../core/services/useSystemEnvironment'
import { useDesktopStore } from '../core/desktop.store'
import { isDialog, type ShellAppId, type ShellWindow } from '../core/desktop.types'
import { useWindowMotion } from './window-motion'

const contents = {
  edge: EdgeApp,
  explorer: ExplorerApp,
  settings: SettingsApp,
  notes: NotesApp,
  note: NoteWindow,
  'get-started': GetStartedApp,
  run: RunApp,
  'run-error': RunErrorApp,
  winver: WinverApp,
} satisfies Record<ShellAppId, unknown>

const edges = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const
const MIN_WIDTH = 320
const MIN_HEIGHT = 240

export interface Overview { x: number; y: number; scale: number }

export function AppWindow({ window: win, active, overview, closing, onPick, onClosed }: {
  window: ShellWindow
  active: boolean
  overview: Overview | null
  closing: boolean
  onPick: () => void
  onClosed: () => void
}) {
  const { t } = useTranslation('desktop')
  const focus = useDesktopStore(state => state.focus)
  const change = useDesktopStore(state => state.change)
  const start = useRef<{ x: number; y: number; win: ShellWindow } | null>(null)
  const Content = contents[win.app]
  const element = useRef<HTMLElement>(null)
  const { reducedMotion } = useSystemEnvironment()
  useWindowMotion(element, win, { overview: !!overview, closing, reduced: reducedMotion, onClosed })

  const style: CSSProperties = { zIndex: win.z }
  if (!win.snap) Object.assign(style, { left: win.x, top: win.y, width: win.width, height: win.height })
  if (overview) style.transform = `translate(${overview.x}px, ${overview.y}px) scale(${overview.scale})`

  return (
    <section ref={element} className="x10-window" data-app={win.app} data-snap={win.snap ?? 'none'}
      data-active={active} data-minimized={win.minimized && !overview} data-overview={!!overview}
      inert={closing || (win.minimized && !overview)} aria-label={t(`apps.${win.app}`)} style={style}
      onPointerDown={() => focus(win.id)}>
      <Content window={win} />
      {!win.snap && !isDialog(win.app) && edges.map(edge => (
        <div key={edge} className="x10-resize" data-edge={edge}
          onPointerDown={event => {
            start.current = { x: event.clientX, y: event.clientY, win }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={event => {
            if (!start.current) return
            const { x, y, win: from } = start.current
            const dx = event.clientX - x
            const dy = event.clientY - y
            const west = edge.includes('w')
            const north = edge.startsWith('n')
            const width = Math.max(MIN_WIDTH, from.width + (edge.includes('e') ? dx : west ? -dx : 0))
            const height = Math.max(MIN_HEIGHT, from.height + (edge.startsWith('s') ? dy : north ? -dy : 0))
            change(win.id, {
              width, height,
              x: west ? from.x + from.width - width : from.x,
              y: north ? Math.max(0, from.y + from.height - height) : from.y,
            })
          }}
          onPointerUp={() => { start.current = null }}
          onPointerCancel={() => { start.current = null }} />
      ))}
      {overview && <button type="button" className="x10-overview-pick"
        aria-label={t(`apps.${win.app}`)} onClick={onPick} />}
    </section>
  )
}
