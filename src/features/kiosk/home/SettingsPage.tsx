import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../core/state/system.store'
import { ExperiencesPage } from '../../mshell/ExperiencesPage'
import { EndingPage } from '../../ending/EndingPage'
import { RecoveryPage } from '../../recovery/RecoveryPage'
import { Card } from '../../shell/apps/SettingsCard'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { systemInfo } from '../../shell/core/system-info'
import { Slider, Switch } from '../../shell/desktop/controls'
import { NetworkList } from '../../shell/desktop/NetworkList'
import { deviceModel, orderDevice } from '../core/device'
import { kioskWallpaper, kioskWallpaperIds } from '../core/kiosk.assets'
import { useKioskStore } from '../core/kiosk.store'
import { startupAppIds, type StartupAppId } from '../core/kiosk.types'

const sections = ['device', 'startup', 'network', 'portal', 'privacy', 'experiences', 'recovery', 'about', 'ending'] as const
type Section = typeof sections[number]

function PortalPassword() {
  const { t } = useTranslation('kiosk')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [result, setResult] = useState<string | null>(null)
  return <form className="ki-form" autoComplete="off" onSubmit={event => {
    event.preventDefault()
    const { error } = orderDevice({ do: 'password', current, next })
    setResult(error ? `portal.errors.${error}` : 'settings.passwordChanged')
    if (!error) { setCurrent(''); setNext('') }
  }}>
    <label>{t('settings.current')}<input type="password" value={current} autoComplete="off" onChange={event => setCurrent(event.target.value)} /></label>
    <label>{t('settings.next')}<input type="password" value={next} autoComplete="off" onChange={event => setNext(event.target.value)} /></label>
    <button type="submit" className="ki-button" disabled={!current || next.length < 4}>{t('settings.change')}</button>
    {result && <p role="status">{t(result)}</p>}
  </form>
}

export function SettingsPage() {
  const { t } = useTranslation(['kiosk', 'desktop'])
  const [section, setSection] = useState<Section>('device')
  const device = useKioskStore()
  const { set } = useKioskStore.getState()
  const { deviceName, preferences, privacySettings, setPreference } = useSystemStore()
  const { brightness, volume, update } = useDesktopStore()
  const toggle = (title: string, body: string, checked: boolean, onChange: (on: boolean) => void) =>
    <Card title={title} body={body}><Switch label={title} checked={checked} onChange={onChange} /></Card>
  const start = (app: StartupAppId, assigned: boolean) => orderDevice({ do: 'startup', app, assigned })

  return <div className="ki-settings">
    <nav aria-label={t('pages.settings')}>{sections.map(id => <button key={id} type="button" aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}>
      {id === 'experiences' ? t('desktop:mshell.title') : id === 'recovery' || id === 'ending' ? t(`desktop:settings.pages.${id}`) : t(`settings.sections.${id}`)}</button>)}</nav>
    <section key={section}>
      <h1>{id(section)}</h1>
      {section === 'device' && <>
        <Card title={t('device.name')} body={deviceName} /><Card title={t('device.model')} body={deviceModel} />
        <div className="ki-wallpapers">{kioskWallpaperIds.map(item => <button key={item} type="button" aria-pressed={device.wallpaper === item} onClick={() => set({ wallpaper: item })}>
          <img src={kioskWallpaper(item, '-thumbnail')} alt="" />{t(`settings.wallpapers.${item}`)}</button>)}</div>
        {toggle(t('settings.dark'), t('settings.darkBody'), device.theme === 'dark', on => set({ theme: on ? 'dark' : 'light' }))}
        {toggle(t('desktop:settings.transparency'), t('desktop:settings.transparencyBody'), preferences.transparency, on => setPreference('transparency', on))}
        {toggle(t('desktop:settings.motion'), t('desktop:settings.motionBody'), preferences.motion !== 'reduced', on => setPreference('motion', on ? 'full' : 'reduced'))}
        <Card title={t('settings.volume')}><Slider label={t('settings.volume')} value={volume} onChange={value => update({ volume: value })} /></Card>
        <Card title={t('settings.brightness')}><Slider label={t('settings.brightness')} value={brightness} min={20} onChange={value => update({ brightness: value })} /></Card>
      </>}
      {section === 'startup' && <>
        <p>{t('settings.startupBody')}</p>
        <Card title={t('settings.startup')}><select value={device.startup} aria-label={t('settings.startup')} onChange={event => start(event.target.value as StartupAppId, device.assigned)}>
          {startupAppIds.map(item => <option key={item} value={item}>{t(`apps.${item}`)}</option>)}</select></Card>
        <Card title={t('settings.assigned')} body={t('settings.assignedBody')}><Switch label={t('settings.assigned')} checked={device.assigned} disabled={device.startup === 'device'}
          onChange={on => start(device.startup, on)} /></Card>
        {device.assigned && <button type="button" className="ki-button" data-primary onClick={() => { useKioskStore.setState({ confined: true }); device.open(device.startup) }}>{t('settings.assignNow')}</button>}
      </>}
      {section === 'network' && <NetworkList />}
      {section === 'portal' && <>
        <p>{t('settings.portalBody')}</p>
        {toggle(t('settings.portal'), t('settings.portalOn'), device.portalOpen, on => set({ portalOpen: on }))}
        <Card title={t('settings.portalUser')} body="administrator" />
        <h2>{t('settings.portalPassword')}</h2><PortalPassword />
      </>}
      {section === 'privacy' && <>
        <Card title={t('settings.diagnostics')} body={t(`settings.level.${device.diagnostics}Body`)}><select value={device.diagnostics} aria-label={t('settings.diagnostics')}
          onChange={event => orderDevice({ do: 'diagnostics', level: event.target.value === 'full' ? 'full' : 'basic' })}>
          <option value="basic">{t('settings.level.basic')}</option><option value="full">{t('settings.level.full')}</option></select></Card>
        {toggle(t('desktop:settings.privacy.location'), t('settings.locationBody'), privacySettings.location, on => orderDevice({ do: 'location', on }))}
      </>}
      {section === 'experiences' && <ExperiencesPage />}
      {section === 'recovery' && <RecoveryPage />}
      {section === 'ending' && <EndingPage />}
      {section === 'about' && <>
        <Card title={t('desktop:settings.edition')} body={`${systemInfo.product} · Kiosk`} /><Card title={t('device.version')} body={device.build} />
        <p>{t('settings.notice')}</p><p>{t('desktop:winver.about')}</p><p>{t('desktop:winver.trademark')}</p>
      </>}
    </section>
  </div>

  function id(value: Section) { return value === 'experiences' || value === 'recovery' || value === 'ending' ? t(`desktop:settings.pages.${value}`) : t(`settings.sections.${value}`) }
}
