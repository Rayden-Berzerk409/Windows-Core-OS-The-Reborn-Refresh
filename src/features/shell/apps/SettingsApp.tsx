import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Accessibility20Regular, Alert20Regular, Apps20Regular, ArrowSync24Regular, Battery1020Regular,
  Bluetooth20Regular, BrightnessHigh20Regular, CheckmarkCircle24Filled, ChevronRight16Regular,
  Clock20Regular, Color20Regular, DarkTheme20Regular, Desktop20Regular, DoorArrowLeft20Regular, Info20Regular,
  Keyboard20Regular, Laptop20Regular, LocalLanguage20Regular, PaintBrush20Regular, Person20Regular,
  Search16Regular, ShieldTask20Regular, Speaker220Regular, Wifi120Regular,
  WindowMultipleSwap20Regular, Wrench20Regular,
} from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { accountPictureTypes, privacySettingIds, readAccountPicture } from '../../../core/account'
import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../core/desktop.store'
import type { ShellWindow } from '../core/desktop.types'
import { shellAssets, shellIcon } from '../core/shell.assets'
import { useShellNetwork } from '../core/shell.hooks'
import { playVolumeSample } from '../core/sound'
import { Slider, Switch } from '../desktop/controls'
import { NetworkList } from '../desktop/NetworkList'
import { extraApps, startApps, useInstalledApps } from '../desktop/shell-apps'
import { systemInfo } from '../core/system-info'
import { ExperiencesPage } from '../../mshell/ExperiencesPage'
import { EndingPage } from '../../ending/EndingPage'
import { RecoveryPage } from '../../recovery/RecoveryPage'
import { Card } from './SettingsCard'
import { TitleBar } from '../desktop/TitleBar'

const sections = [
  ['system', Desktop20Regular], ['bluetooth', Bluetooth20Regular], ['network', Wifi120Regular],
  ['personalization', PaintBrush20Regular], ['apps', Apps20Regular], ['accounts', Person20Regular],
  ['time', Clock20Regular], ['accessibility', Accessibility20Regular], ['privacy', ShieldTask20Regular],
  ['update', ArrowSync24Regular],
] as const

const subpages = ['display', 'sound', 'notifications', 'experiences', 'recovery', 'about', 'ending'] as const
type SectionId = typeof sections[number][0]
type PageId = SectionId | typeof subpages[number]
const pageIds: readonly string[] = [...sections.map(([id]) => id), ...subpages]
const toPage = (value: string | null): PageId =>
  value && pageIds.includes(value) ? value as PageId : 'system'

const accents = ['#0078D4', '#0063B1', '#744DA9', '#C239B3', '#E3008C', '#D13438', '#CA5010', '#C19C00', '#107C10', '#018574', '#2D7D9A', '#5D5A58']

function UpdatePage() {
  const { t } = useTranslation('desktop')
  const [state, setState] = useState<'idle' | 'checking' | 'done'>('idle')
  function check() {
    setState('checking')
    window.setTimeout(() => setState('done'), 3200)
  }
  return <div className="x10-update" data-state={state}>
    {state === 'checking' ? <ArrowSync24Regular /> : <CheckmarkCircle24Filled />}
    <div><h2>{t(state === 'checking' ? 'settings.update.checking' : 'settings.update.ready')}</h2>
      <p>{t(state === 'done' ? 'settings.update.now' : 'settings.update.today')}</p></div>
    <button type="button" data-primary disabled={state === 'checking'} onClick={check}>{t('settings.update.check')}</button>
  </div>
}

function AccountPictureCard() {
  const { t } = useTranslation('desktop')
  const setPreference = useSystemStore(state => state.setPreference)
  const [error, setError] = useState(false)
  return <Card icon={<Person20Regular />} title={t('settings.picture')} body={t(error ? 'settings.pictureError' : 'settings.pictureBody')}>
    <label className="x10-file-button">{t('settings.browse')}
      <input type="file" accept={accountPictureTypes} onChange={event => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        readAccountPicture(file).then(
          picture => { setPreference('accountPicture', picture); setError(false) },
          () => setError(true),
        )
      }} />
    </label>
  </Card>
}

export function SettingsApp({ window: win }: { window: ShellWindow }) {
  const { t } = useTranslation('desktop')
  const preferences = useSystemStore(state => state.preferences)
  const setPreference = useSystemStore(state => state.setPreference)
  const account = useSystemStore(state => state.userAccount)
  const deviceName = useSystemStore(state => state.deviceName)
  const privacy = useSystemStore(state => state.privacySettings)
  const setPrivacy = useSystemStore(state => state.setPrivacySetting)
  const { theme, volume, brightness, toggles } = useDesktopStore()
  const { update, toggle, open, change } = useDesktopStore.getState()
  const network = useShellNetwork()
  const installed = useInstalledApps()
  const [query, setQuery] = useState('')

  const page = toPage(win.param)
  const go = (param: PageId) => { change(win.id, { param }); setQuery('') }
  const parent = subpages.some(id => id === page) ? 'system' : page
  const picture = preferences.accountPicture ?? defaultPicture
  const search = query.trim().toLocaleLowerCase()
  const kind = account?.kind === 'local' ? t('settings.localAccount') : account?.email

  const card = (id: PageId, icon: ReactNode) =>
    <Card icon={icon} title={t(`settings.pages.${id}`)} body={t(`settings.hints.${id}`)} onClick={() => go(id)} />

  function content(): ReactNode {
    switch (page) {
      case 'system': return <>
        <div className="x10-device">
          <img src={shellAssets.wallpaperThumbnail} alt="" />
          <div><h2>{deviceName}</h2><p>Windows 10X</p></div>
          <button type="button" onClick={() => go('network')}><Wifi120Regular /><span>{t('settings.pages.network')}
            <small>{network.name ?? t('network.disconnected')}</small></span></button>
          <button type="button" onClick={() => go('update')}><ArrowSync24Regular /><span>{t('settings.pages.update')}
            <small>{t('settings.update.ready')}</small></span></button>
        </div>
        {card('display', <Desktop20Regular />)}
        {card('sound', <Speaker220Regular />)}
        {card('notifications', <Alert20Regular />)}
        <Card icon={<Battery1020Regular />} title={t('settings.battery')} body={t('settings.batteryBody')} />
        {card('experiences', <WindowMultipleSwap20Regular />)}
        {card('recovery', <Wrench20Regular />)}
        {card('about', <Info20Regular />)}
        {card('ending', <DoorArrowLeft20Regular />)}
      </>
      case 'display': return <>
        <Card icon={<BrightnessHigh20Regular />} title={t('quick.brightness')} body={t('settings.brightnessBody')}>
          <Slider label={t('quick.brightness')} min={20} value={brightness} onChange={value => update({ brightness: value })} /></Card>
        <Card icon={<DarkTheme20Regular />} title={t('quick.nightLight')} body={t('settings.nightLightBody')}>
          <Switch label={t('quick.nightLight')} checked={toggles.nightLight} onChange={() => toggle('nightLight')} /></Card>
      </>
      case 'sound': return <Card icon={<Speaker220Regular />} title={t('quick.volume')} body={t('settings.volumeBody')}>
        <Slider label={t('quick.volume')} value={volume} onChange={value => update({ volume: value })} onCommit={playVolumeSample} /></Card>
      case 'notifications': return <Card icon={<Alert20Regular />} title={t('quick.focus')} body={t('settings.focusBody')}>
        <Switch label={t('quick.focus')} checked={toggles.focus} onChange={() => toggle('focus')} /></Card>
      case 'experiences': return <ExperiencesPage />
      case 'recovery': return <RecoveryPage />
      case 'ending': return <EndingPage />
      case 'about': return <>
        <Card icon={<Laptop20Regular />} title={deviceName ?? ''} body={t('settings.virtual')} />
        <section className="x10-specs"><h3>{t('settings.specs')}</h3><dl>
          <dt>{t('settings.edition')}</dt><dd>{systemInfo.product}</dd>
          <dt>{t('settings.version')}</dt><dd>{t('settings.versionValue', systemInfo)}</dd>
          <dt>{t('settings.build')}</dt><dd>{t('settings.buildValue', systemInfo)}</dd>
          <dt>{t('settings.core')}</dt><dd>{systemInfo.product}</dd>
          <dt>{t('settings.cshell')}</dt><dd>{t('settings.cshellValue', systemInfo)}</dd>
          <dt>{t('settings.mshell')}</dt><dd>{t('settings.mshellValue', systemInfo)}</dd>
          <dt>{t('settings.owner')}</dt><dd>{account?.displayName}<br />{deviceName}</dd>
        </dl><p>{t('winver.about')}</p><p>{t('winver.trademark')}</p></section>
      </>
      case 'bluetooth': return <Card icon={<Bluetooth20Regular />} title="Bluetooth" body={t('settings.discoverable', { name: deviceName })}>
        <Switch label="Bluetooth" checked={toggles.bluetooth} onChange={() => toggle('bluetooth')} /></Card>
      case 'network': return <>
        <Card icon={<Wifi120Regular />} title={network.name ?? t('network.wifi')} body={t(network.connection ? 'network.connected' : 'network.disconnected')} />
        <section className="x10-specs"><NetworkList /></section>
      </>
      case 'personalization': return <>
        <div className="x10-themes">
          {(['light', 'dark'] as const).map(id => <button key={id} type="button" aria-pressed={theme === id} onClick={() => update({ theme: id })}>
            <span data-theme={id} style={{ backgroundImage: `url("${shellAssets.wallpaperThumbnail}")` }}><i /></span>{t(`settings.themes.${id}`)}</button>)}
        </div>
        <Card icon={<DarkTheme20Regular />} title={t('settings.transparency')} body={t('settings.transparencyBody')}>
          <Switch label={t('settings.transparency')} checked={preferences.transparency} onChange={checked => setPreference('transparency', checked)} /></Card>
        <section className="x10-specs"><h3><Color20Regular />{t('settings.accent')}</h3><div className="x10-accents">
          {accents.map(color => <button key={color} type="button" style={{ background: color }} aria-label={color}
            aria-pressed={preferences.accentColor.toUpperCase() === color} onClick={() => setPreference('accentColor', color)} />)}</div></section>
      </>
      case 'apps': return [...startApps, ...extraApps, ...installed].map(app =>
        <Card key={app.id} icon={<img src={shellIcon(app.icon)} alt="" />} title={t(`apps.${app.id}`)}
          body={t(app.opens ? 'settings.appReady' : 'settings.appSoon')}
          onClick={app.opens && app.id !== 'settings' ? () => open(app.opens ?? 'edge', app.param) : undefined} />)
      case 'accounts': return <>
        <div className="x10-account"><img src={picture} alt="" /><div><h2>{account?.displayName}</h2><p>{kind}</p></div></div>
        <AccountPictureCard />
        {preferences.accountPicture && <Card icon={<Person20Regular />} title={t('settings.pictureReset')} onClick={() => setPreference('accountPicture', null)} />}
      </>
      case 'time': return <>
        <Card icon={<Clock20Regular />} title={t('settings.timeZone')} body={preferences.timeZone.replaceAll('_', ' ')} />
        <Card icon={<LocalLanguage20Regular />} title={t('settings.language')}>
          <select value={preferences.displayLanguage} aria-label={t('settings.language')} onChange={event => {
            const value = event.target.value
            if (value === 'es' || value === 'en' || value === 'pt-BR') setPreference('displayLanguage', value)
          }}><option value="es">Español</option><option value="en">English</option><option value="pt-BR">Português (Brasil)</option></select></Card>
        <Card icon={<LocalLanguage20Regular />} title={t('settings.region')} body={preferences.regionalFormat} />
        <Card icon={<Keyboard20Regular />} title={t('quick.keyboard')} body={t(`keyboards.${preferences.keyboardLayout}`)} />
      </>
      case 'accessibility': return <>
        <Card icon={<Accessibility20Regular />} title={t('settings.motion')} body={t('settings.motionBody')}>
          <Switch label={t('settings.motion')} checked={preferences.motion !== 'reduced'} onChange={checked => setPreference('motion', checked ? 'full' : 'reduced')} /></Card>
        <Card icon={<DarkTheme20Regular />} title={t('settings.transparency')} body={t('settings.transparencyBody')}>
          <Switch label={t('settings.transparency')} checked={preferences.transparency} onChange={checked => setPreference('transparency', checked)} /></Card>
      </>
      case 'privacy': return privacySettingIds.map(id => <Card key={id} icon={<ShieldTask20Regular />} title={t(`settings.privacy.${id}`)}>
        <Switch label={t(`settings.privacy.${id}`)} checked={privacy[id]} onChange={checked => setPrivacy(id, checked)} /></Card>)
      case 'update': return <UpdatePage />
    }
  }

  return <>
    <TitleBar window={win}><img src={shellIcon('settings')} alt="" /><span>{t('apps.settings')}</span></TitleBar>
    <div className="x10-settings">
      <nav>
        <button type="button" className="x10-settings-user" onClick={() => go('accounts')}>
          <img src={picture} alt="" /><span>{account?.displayName}<small>{kind}</small></span></button>
        <label><input value={query} placeholder={t('settings.search')} aria-label={t('settings.search')}
          onChange={event => setQuery(event.target.value)} /><Search16Regular /></label>
        {sections.map(([id, Icon]) => <button key={id} type="button" data-selected={!search && parent === id} onClick={() => go(id)}>
          <Icon />{t(`settings.pages.${id}`)}</button>)}
      </nav>
      <div className="x10-settings-page" data-page={page} key={search ? 'search' : page}>
        {search ? <><h1>{t('start.results')}</h1>
          {(pageIds as readonly PageId[]).filter(id => t(`settings.pages.${id}`).toLocaleLowerCase().includes(search))
            .map(id => <Card key={id} title={t(`settings.pages.${id}`)} onClick={() => go(id)} />)}</>
          : <><h1>{parent !== page && <><button type="button" onClick={() => go('system')}>{t('settings.pages.system')}</button><ChevronRight16Regular /></>}
            {t(`settings.pages.${page}`)}</h1>{content()}</>}
      </div>
    </div>
  </>
}
