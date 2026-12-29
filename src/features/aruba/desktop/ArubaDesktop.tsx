import { useEffect, useRef, type ComponentType, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert24Regular, CheckmarkCircle24Regular, ChevronUp24Regular } from '@fluentui/react-icons'

import { setupAssets } from '../../../assets/setup.assets'
import { useSystemStore } from '../../../core/state/system.store'
import { ShellNotices } from '../../mshell/ShellNotices'
import { ShellStrip } from '../../mshell/ShellStrip'
import { useMShellUI } from '../../mshell/mshell.ui'
import { Backdrop } from '../access/Backdrop'
import { ConnectApp } from '../apps/ConnectApp'
import { ArubaEdge } from '../apps/ArubaEdge'
import { ExcelApp } from '../apps/ExcelApp'
import { PowerBIApp } from '../apps/PowerBIApp'
import { PowerPointApp } from '../apps/PowerPointApp'
import { ArubaSettings } from '../apps/ArubaSettings'
import { StoreApp } from '../apps/StoreApp'
import { TeamsApp } from '../apps/TeamsApp'
import { WhiteboardApp } from '../apps/WhiteboardApp'
import { WordApp } from '../apps/WordApp'
import { arubaIcon } from '../core/aruba.assets'
import { isKeptAwake, useFormat, useNow } from '../core/aruba.hooks'
import { useArubaStore, type ArubaPanel, type ArubaWindow } from '../core/aruba.store'
import type { ArubaAppId } from '../core/aruba.types'
import { EndSession } from './EndSession'
import { CalendarPanel, Notifications, QuickStatus } from './Panels'
import { StartPanel } from './StartPanel'

const contents: Record<ArubaAppId, ComponentType<{ request: ArubaWindow['request'] }>> = {
  teams: TeamsApp, whiteboard: WhiteboardApp, connect: ConnectApp, edge: ArubaEdge, powerpoint: PowerPointApp,
  word: WordApp, excel: ExcelApp, powerbi: PowerBIApp, store: StoreApp, settings: ArubaSettings,
}

function TaskViewIcon() {
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.500" aria-hidden="true">
    <rect x="7" y="5.750" width="10" height="12.500" rx="1.500" /><path d="M4.500 6.500h-1v11h1M19.500 6.500h1v11h-1" strokeLinecap="round" /></svg>
}

/* Two apps share the screen; the handle between them changes the halves. */
function Divider() {
  const { t } = useTranslation('aruba')
  const ratio = useArubaStore(state => state.ratio)
  const { update } = useArubaStore.getState()
  const limit = (value: number) => Math.min(.72, Math.max(.28, value))
  return <div className="aruba-divider" role="separator" aria-orientation="vertical" aria-label={t('window.divider')} tabIndex={0}
    aria-valuenow={Math.round(ratio * 100)} style={{ left: `${ratio * 100}%` }}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft') update({ ratio: limit(ratio - .04) })
      if (event.key === 'ArrowRight') update({ ratio: limit(ratio + .04) })
    }}
    onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
    onPointerMove={event => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
      const area = event.currentTarget.parentElement!.getBoundingClientRect()
      update({ ratio: limit((event.clientX - area.left) / area.width) })
    }} />
}

export function ArubaDesktop({ shown }: { shown: boolean }) {
  const { t } = useTranslation(['aruba', 'desktop'])
  const { windows, left, right, ratio, picking, start, panel, ending } = useArubaStore()
  const autoEnd = useArubaStore(state => state.autoEnd)
  const notices = useArubaStore(state => state.notices.length) + useSystemStore(state => state.mshellNotices.length)
  const room = useSystemStore(state => state.deviceName)
  const overview = useMShellUI(state => state.view === 'overview')
  const covered = useMShellUI(state => state.view !== null)
  const now = useNow()
  const format = useFormat()
  const touched = useRef(0)
  const { close, open, show, update } = useArubaStore.getState()

  /* Nobody in the room: the session ends by itself, as in Windows 10 Team. */
  useEffect(() => {
    if (!shown || !autoEnd) return
    const touch = () => { touched.current = Date.now() }
    touch()
    const timer = window.setInterval(() => {
      if (isKeptAwake()) touch()
      if (useArubaStore.getState().ending === null && Date.now() - touched.current > autoEnd * 60_000) update({ ending: 60 })
    }, 5000)
    window.addEventListener('pointerdown', touch)
    window.addEventListener('keydown', touch)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('pointerdown', touch)
      window.removeEventListener('keydown', touch)
    }
  }, [autoEnd, shown, update])

  useEffect(() => {
    if (!shown) return
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !useMShellUI.getState().view) update({ start: null, panel: null })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [shown, update])

  const columns = Math.max(1, Math.ceil(Math.sqrt(windows.length)))
  const rows = Math.max(1, Math.ceil(windows.length / columns))
  const scale = Math.min(.5, .9 / columns - .025, .62 / rows - .06)

  function place(app: ArubaAppId, index: number): CSSProperties {
    if (overview) {
      const row = Math.floor(index / columns)
      const inRow = Math.min(columns, windows.length - row * columns)
      // The shells take the lower part of the screen.
      const x = (index % columns - (inRow - 1) / 2) * (scale * 100 + 2.500)
      const y = (row - (rows - 1) / 2) * (scale * 100 + 6) - 14
      return { left: 0, width: '100%', transform: `translate(${x}%, ${y}%) scale(${scale})` }
    }
    if (app === left) return { left: 0, width: right || picking ? `calc(${ratio * 100}% - 4px)` : '100%' }
    if (app === right) return { left: `calc(${ratio * 100}% + 4px)`, width: `calc(${(1 - ratio) * 100}% - 4px)` }
    return { left: 0, width: '100%' }
  }

  const togglePanel = (id: ArubaPanel) => update({ panel: panel === id ? null : id, start: null })
  const modal = typeof ending === 'number'

  return (
    <div className="aruba-desktop" data-overview={overview} inert={covered && !overview}>
      <div className="aruba-stage" inert={modal} onPointerDown={() => { if (start || panel) update({ start: null, panel: null }) }}
        onClick={event => { if (overview && event.target === event.currentTarget) useMShellUI.getState().close() }}>
        <Backdrop />
        <div className="aruba-hint" hidden={overview || left !== null}><img src={setupAssets.branding.symbolWhite} alt="" /><p>{t('desktop.hint')}</p></div>
        {overview && !windows.length && <p className="aruba-hint">{t('desktop:taskbar.noWindows')}</p>}
        {windows.map(({ app, request }, index) => {
          const Content = contents[app]
          const visible = overview || app === left || app === right
          return <section key={app} className="aruba-window" hidden={!visible} style={place(app, index)} aria-label={t(`apps.${app}`)}>
            <div inert={overview}><Content request={request} /></div>
            {overview && <>
              <button type="button" className="aruba-pick" aria-label={t(`apps.${app}`)} onClick={() => { show(app); useMShellUI.getState().close() }} />
              <span className="aruba-card"><img src={arubaIcon(app)} alt="" />{t(`apps.${app}`)}
                <button type="button" aria-label={t('desktop:window.close')} onClick={() => close(app)}>×</button></span></>}
          </section>
        })}
        {!overview && right && <Divider />}
        {!overview && picking && <div className="aruba-picker" style={{ left: `calc(${ratio * 100}% + 4px)` }}><StartPanel page="home" half /></div>}
      </div>

      {overview && <ShellStrip />}
      {start && !overview && <div className="aruba-smoke" data-kind="start" onClick={() => update({ start: null })}><StartPanel page={start} /></div>}
      {panel && !overview && <div key={panel} className="aruba-panel-host">
        {panel === 'quick' ? <QuickStatus /> : panel === 'notifications' ? <Notifications /> : <CalendarPanel />}</div>}

      <nav className="aruba-taskbar" aria-label={t('desktop:taskbar.label')} inert={modal}>
        <strong>{room}</strong>
        <div>
          <button type="button" aria-label={t('start.label')} title={t('start.label')} aria-expanded={!!start}
            onClick={() => { useMShellUI.getState().close(); update({ start: start ? null : 'home', panel: null }) }}>
            <img src={setupAssets.branding.symbolWhite} alt="" /></button>
          <button type="button" aria-label={t('desktop:taskbar.overview')} title={t('desktop:taskbar.overview')} aria-expanded={overview}
            onClick={() => { update({ start: null, panel: null }); if (overview) useMShellUI.getState().close(); else useMShellUI.getState().open('overview') }}><TaskViewIcon /></button>
          <hr />
          <button type="button" data-end onClick={() => { useMShellUI.getState().close(); update({ ending: 10, start: null, panel: null }) }}><CheckmarkCircle24Regular />{t('end.action')}</button>
        </div>
        <div>
          <button type="button" aria-label={t('panel.quick')} title={t('panel.quick')} aria-expanded={panel === 'quick'} onClick={() => togglePanel('quick')}><ChevronUp24Regular /></button>
          <button type="button" aria-label={t('panel.notifications')} title={t('panel.notifications')} data-count={notices || undefined}
            aria-expanded={panel === 'notifications'} onClick={() => togglePanel('notifications')}><Alert24Regular /></button>
          <button type="button" data-clock aria-label={t('panel.calendar')} aria-expanded={panel === 'calendar'} onClick={() => togglePanel('calendar')}>{format.time(now)}</button>
        </div>
      </nav>

      {typeof ending === 'number' && <EndSession seconds={ending} />}
      {!modal && <ShellNotices aside={panel !== null} onSettings={() => open('settings', 'experiences')} />}
    </div>
  )
}
