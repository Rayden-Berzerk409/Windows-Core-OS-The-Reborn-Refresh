import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AppsListDetail24Regular, ArrowDownload20Regular, Book24Regular, DeveloperBoard24Regular, Dismiss20Regular, FullScreenMaximize20Regular,
  FullScreenMinimize20Regular, LockClosed20Regular, Navigation24Regular, PersonLock24Regular, Power24Regular, Settings24Regular,
  Speaker220Regular, SpeakerMute20Regular, Wifi120Regular, WifiOff20Regular, WindowConsole20Regular, WindowMultipleSwap20Regular,
} from '@fluentui/react-icons'

import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { useShellClock } from '../../shell/core/shell.hooks'
import { DigitsApp } from '../apps/DigitsApp'
import { GitHubApp } from '../apps/GitHubApp'
import { KioskEdge } from '../apps/KioskEdge'
import { UpdateApp } from '../apps/UpdateApp'
import { kioskIcon } from '../core/kiosk.assets'
import { useKioskStore } from '../core/kiosk.store'
import type { DevicePage, KioskAppId } from '../core/kiosk.types'
import { AppsPage } from './AppsPage'
import { ConsolePage } from './ConsolePage'
import { HomePage } from './HomePage'
import { LearnPage } from './LearnPage'
import { SettingsPage } from './SettingsPage'

const pages = [
  ['home', DeveloperBoard24Regular], ['apps', AppsListDetail24Regular],
  ['console', WindowConsole20Regular], ['learn', Book24Regular],
] as const satisfies readonly (readonly [DevicePage, unknown])[]

const apps = { edge: KioskEdge, github: GitHubApp, mnist: DigitsApp, update: UpdateApp } as const

/* The screen of the device: its default app, one app at a time and a rail. */
export function Kiosk() {
  const { t } = useTranslation(['kiosk', 'desktop'])
  const { app, page, running, confined, message, update } = useKioskStore()
  const { show, open, close, leaveAssigned, set } = useKioskStore.getState()
  const connected = useVirtualNetworkStore(state => state.connection !== null)
  const volume = useDesktopStore(state => state.volume)
  const { lockShell, powerShell } = useSystemStore.getState()
  const { clock } = useShellClock()
  const [wide, setWide] = useState(false)
  const [whole, setWhole] = useState(false)
  const [power, setPower] = useState(false)
  const full = confined || whole
  const waiting = update.stage === 'available' || update.stage === 'restart'

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => set({ message: null }), 9000)
    return () => window.clearTimeout(timer)
  }, [message, set])

  const go = (action: () => void) => { setPower(false); setWide(false); action() }
  const rail = (id: string, label: string, icon: React.ReactNode, action: () => void, current = false) =>
    <button key={id} type="button" title={label} aria-label={label} aria-current={current ? 'page' : undefined} onClick={() => go(action)}>
      {icon}<span>{label}</span></button>

  return (
    <div className="ki-desktop" data-full={full} data-wide={wide}>
      {!full && <nav className="ki-rail" aria-label={t('rail.label')}>
        <button type="button" className="ki-rail-toggle" aria-label={t('rail.toggle')} aria-expanded={wide} onClick={() => setWide(!wide)}><Navigation24Regular /></button>
        {pages.map(([id, Icon]) => rail(id, t(`pages.${id}`), <Icon />, () => show(id), app === 'device' && page === id))}
        {running.length > 1 && <hr />}
        {running.filter(id => id !== 'device').map(id =>
          rail(id, t(`apps.${id}`), <img src={kioskIcon(id)} alt="" />, () => open(id), app === id))}
        <i />
        {rail('experiences', t('desktop:mshell.title'), <WindowMultipleSwap20Regular />, () => useMShellUI.getState().open('overview'))}
        {rail('lock', t('rail.lock'), <PersonLock24Regular />, () => lockShell())}
        {rail('settings', t('pages.settings'), <Settings24Regular />, () => show('settings'), app === 'device' && page === 'settings')}
        <div className="ki-power">
          <button type="button" title={t('desktop:access.power')} aria-label={t('desktop:access.power')} aria-expanded={power} onClick={() => setPower(!power)}><Power24Regular /><span>{t('desktop:access.power')}</span></button>
          {power && <div className="ki-flyout">
            <button type="button" data-restart="ask" onClick={() => powerShell('restart')}>{t('power.restart')}</button>
            <button type="button" onClick={() => powerShell('shutdown')}>{t('power.off')}</button></div>}
        </div>
      </nav>}

      <div className="ki-main">
        {app === 'device' && <section className="ki-page" data-page={page} key={page}>
          {page === 'home' ? <HomePage /> : page === 'apps' ? <AppsPage /> : page === 'console' ? <ConsolePage />
            : page === 'learn' ? <LearnPage /> : <SettingsPage />}
        </section>}
        {running.map((id: KioskAppId) => {
          if (id === 'device') return null
          const App = apps[id]
          return <section key={id} className="ki-app" data-app={id} hidden={app !== id} aria-label={t(`apps.${id}`)}><App /></section>
        })}
      </div>

      {!full && <footer className="ki-status">
        <strong>{t(app === 'device' ? `pages.${page}` : `apps.${app}`)}</strong>
        {app !== 'device' && <button type="button" onClick={() => close(app)}><Dismiss20Regular />{t('status.close')}</button>}
        <i />
        {waiting && app !== 'update' && <button type="button" data-attention onClick={() => open('update')}><ArrowDownload20Regular />{t(update.stage === 'restart' ? 'status.restart' : 'status.updates')}</button>}
        <span title={t(connected ? 'desktop:network.connected' : 'device.offline')}>{connected ? <Wifi120Regular /> : <WifiOff20Regular />}</span>
        <span title={`${volume} %`}>{volume ? <Speaker220Regular /> : <SpeakerMute20Regular />}</span>
        <time>{clock}</time>
        <button type="button" aria-label={t('status.full')} title={t('status.full')} onClick={() => setWhole(true)}><FullScreenMaximize20Regular /></button>
      </footer>}
      {full && <button type="button" className="ki-leave" aria-label={t(confined ? 'status.leave' : 'status.exitFull')} title={t(confined ? 'status.leave' : 'status.exitFull')}
        onClick={() => confined ? leaveAssigned() : setWhole(false)}>{confined ? <LockClosed20Regular /> : <FullScreenMinimize20Regular />}</button>}

      {message && <aside className="ki-message" role="alert"><strong>{t('status.message')}</strong><p>{message.text}</p>
        <button type="button" aria-label={t('desktop:window.close')} onClick={() => set({ message: null })}><Dismiss20Regular /></button></aside>}
    </div>
  )
}
