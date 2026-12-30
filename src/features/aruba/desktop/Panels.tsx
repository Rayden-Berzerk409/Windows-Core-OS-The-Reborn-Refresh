import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Accessibility24Regular, Alert24Regular, ArrowCounterclockwise24Regular, BrightnessHigh24Regular, ChevronDown20Regular,
  ChevronUp20Regular, Cloud24Regular, DarkTheme24Regular, Dismiss16Regular, Power24Regular, Speaker224Regular, SpeakerMute24Regular,
  WeatherMoon24Regular, WindowMultipleSwap20Regular,
} from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { mshellNames } from '../../../core/mshell/mshell.policy'
import { useMShellUI } from '../../mshell/mshell.ui'
import { Slider, Switch } from '../../shell/desktop/controls'
import { NetworkList } from '../../shell/desktop/NetworkList'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { playVolumeSample } from '../../shell/core/sound'
import { useFormat, useNow } from '../core/aruba.hooks'
import { useArubaStore } from '../core/aruba.store'

/* Status of the room: volume, large actions and the way to other shells. */
export function QuickStatus() {
  const { t } = useTranslation(['aruba', 'desktop'])
  const volume = useDesktopStore(state => state.volume)
  const brightness = useDesktopStore(state => state.brightness)
  const quiet = useDesktopStore(state => state.toggles.focus)
  const theme = useArubaStore(state => state.theme)
  const preferences = useSystemStore(state => state.preferences)
  const { setPreference, powerShell } = useSystemStore.getState()
  const desktop = useDesktopStore.getState()
  const { open, update } = useArubaStore.getState()
  const [page, setPage] = useState<'access' | 'network' | 'restart' | 'shutdown' | null>(null)

  return <section className="aruba-panel" aria-label={t('panel.quick')}>
    <label>{t('panel.volume')}</label>
    <div className="aruba-panel-slider">
      <button type="button" aria-label={t('desktop:quick.mute')} onClick={() => desktop.update({ volume: volume ? 0 : 45 })}>
        {volume ? <Speaker224Regular /> : <SpeakerMute24Regular />}</button>
      <Slider label={t('panel.volume')} value={volume} onChange={value => desktop.update({ volume: value })} onCommit={playVolumeSample} />
      <output>{volume}</output>
    </div>
    <div className="aruba-panel-slider">
      <span><BrightnessHigh24Regular /></span>
      <Slider label={t('desktop:quick.brightness')} min={20} value={brightness} onChange={value => desktop.update({ brightness: value })} />
      <output>{brightness}</output>
    </div>
    {page ? <div className="aruba-panel-page">
      {page === 'network' && <NetworkList />}
      {page === 'access' && <>
        <Switch label={t('desktop:settings.motion')} checked={preferences.motion !== 'reduced'} onChange={on => setPreference('motion', on ? 'full' : 'reduced')} />
        <Switch label={t('desktop:settings.transparency')} checked={preferences.transparency} onChange={on => setPreference('transparency', on)} /></>}
      {(page === 'restart' || page === 'shutdown') && <><p>{t(`panel.${page}Body`)}</p>
        <button type="button" data-primary data-restart={page === 'restart' ? 'yes' : undefined} onClick={() => powerShell(page)}>{t(`desktop:power.${page}.label`)}</button></>}
      <button type="button" data-restart="no" onClick={() => setPage(null)}>{t('desktop:window.back')}</button>
    </div> : <div className="aruba-panel-tiles">
      <button type="button" aria-pressed={quiet} onClick={() => desktop.toggle('focus')}><WeatherMoon24Regular />{t('panel.quiet')}</button>
      <button type="button" data-restart="ask" onClick={() => setPage('restart')}><ArrowCounterclockwise24Regular />{t('desktop:power.restart.label')}</button>
      <button type="button" onClick={() => setPage('access')}><Accessibility24Regular />{t('desktop:settings.pages.accessibility')}</button>
      <button type="button" aria-pressed={theme === 'dark'} onClick={() => update({ theme: theme === 'dark' ? 'light' : 'dark' })}><DarkTheme24Regular />{t('panel.dark')}</button>
      <button type="button" onClick={() => setPage('network')}><Cloud24Regular />{t('desktop:settings.pages.network')}</button>
      <button type="button" onClick={() => setPage('shutdown')}><Power24Regular />{t('desktop:power.shutdown.label')}</button>
      <button type="button" data-wide onClick={() => { update({ panel: null }); useMShellUI.getState().open('overview') }}><WindowMultipleSwap20Regular />{t('desktop:mshell.title')}</button>
    </div>}
    <footer><button type="button" className="aruba-link" onClick={() => open('settings')}>{t('apps.settings')}</button></footer>
  </section>
}

export function Notifications() {
  const { t } = useTranslation(['aruba', 'desktop'])
  const notices = useArubaStore(state => state.notices)
  const shells = useSystemStore(state => state.mshellNotices)
  const { dismiss } = useArubaStore.getState()

  return <section className="aruba-panel" data-kind="notifications" aria-label={t('panel.notifications')}>
    <h2>{t('panel.notifications')}</h2>
    {shells.map(shell => <article key={shell}><WindowMultipleSwap20Regular />
      <span><strong>{t('desktop:mshell.notice.title', { shell: mshellNames[shell] })}</strong></span>
      <button type="button" aria-label={t('desktop:mshell.notice.dismiss')} onClick={() => useSystemStore.getState().dismissMShellNotice(shell)}><Dismiss16Regular /></button></article>)}
    {notices.map(notice => <article key={notice.id}><Cloud24Regular />
      <span><strong>{notice.name}</strong>{t('panel.saved')}</span>
      <button type="button" aria-label={t('desktop:mshell.notice.dismiss')} onClick={() => dismiss(notice.id)}><Dismiss16Regular /></button></article>)}
    {!notices.length && !shells.length && <div className="aruba-empty"><Alert24Regular />{t('panel.empty')}</div>}
  </section>
}

export function CalendarPanel() {
  const { t } = useTranslation('aruba')
  const now = useNow()
  const format = useFormat()
  const [offset, setOffset] = useState(0)
  const today = new Date(now)
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay())
  const days = Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))

  return <section className="aruba-panel" data-kind="calendar" aria-label={t('panel.calendar')}>
    <time>{format.seconds(now)}</time><p>{format.date(now)}</p>
    <header><strong>{format.month(first)}</strong>
      <button type="button" aria-label={t('panel.previous')} onClick={() => setOffset(offset - 1)}><ChevronUp20Regular /></button>
      <button type="button" aria-label={t('panel.next')} onClick={() => setOffset(offset + 1)}><ChevronDown20Regular /></button></header>
    <div>{days.slice(0, 7).map(day => <b key={day.getDay()}>{format.weekday(day)}</b>)}
      {days.map(day => <span key={day.toISOString()} data-other={day.getMonth() !== first.getMonth()}
        data-today={day.toDateString() === today.toDateString()}>{day.getDate()}</span>)}</div>
  </section>
}
