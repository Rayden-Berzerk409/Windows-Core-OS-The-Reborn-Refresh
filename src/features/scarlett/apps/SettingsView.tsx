import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { rumble, useGamepadStore, type PadInfo } from '../../../core/gamepad/gamepad'
import { useSystemStore } from '../../../core/state/system.store'
import { ButtonMapper } from '../../gamepad/ButtonMapper'
import { ControllerArt } from '../../gamepad/ControllerArt'
import { ExperiencesPage } from '../../mshell/ExperiencesPage'
import { EndingPage } from '../../ending/EndingPage'
import { RecoveryPage } from '../../recovery/RecoveryPage'
import { Card } from '../../shell/apps/SettingsCard'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { systemInfo } from '../../shell/core/system-info'
import { Slider, Switch } from '../../shell/desktop/controls'
import { NetworkList } from '../../shell/desktop/NetworkList'
import { background, backgroundIds } from '../core/scarlett.catalog'
import { useScarlettStore } from '../core/scarlett.store'
import { Sided } from './Views'

const pages = ['general', 'personalization', 'accessories', 'network', 'video', 'power', 'accessibility', 'experiences', 'recovery', 'about', 'ending'] as const
type Page = typeof pages[number]
const accents = ['#107c10', '#0078d4', '#7a43b6', '#c4314b', '#ca5010', '#5d5d5d']
const videoModes = ['hz50', 'hz24', 'hdr', 'vrr', 'lowLatency', 'ycc'] as const

function Accessory({ pad }: { pad: PadInfo }) {
  const { t } = useTranslation('scarlett')
  const [mapping, setMapping] = useState(false)
  const own = useGamepadStore(state => !!state.maps[pad.id])
  const done = useCallback(() => setMapping(false), [])
  if (mapping) return <ButtonMapper pad={pad} onDone={done} />
  return <>
    <Card title={pad.name || t('pad.generic')} body={t(own ? 'accessories.own' : pad.standard ? 'accessories.standard' : 'accessories.unknown')} />
    <div className="sc-actions">
      <button type="button" className="sc-button" onClick={() => setMapping(true)}>{t('mapper.open')}</button>
      {own && <button type="button" className="sc-button" onClick={() => useGamepadStore.getState().setMap(pad.id, null)}>{t('accessories.reset')}</button>}
      {pad.rumble && <button type="button" className="sc-button" onClick={() => rumble(.8, 400)}>{t('accessories.rumble')}</button>}
    </div>
  </>
}

export function SettingsView({ page: asked }: { page: string }) {
  const { t } = useTranslation(['scarlett', 'desktop'])
  const [page, setPage] = useState<Page>(pages.find(id => id === asked) ?? 'general')
  const state = useScarlettStore()
  const pads = useGamepadStore(store => store.pads)
  const { deviceName, preferences, userAccount } = useSystemStore()
  const { setPreference, powerShell } = useSystemStore.getState()
  const { brightness, volume } = useDesktopStore()
  const desktop = useDesktopStore.getState()
  const toggle = (title: string, checked: boolean, onChange: (on: boolean) => void, body?: string) =>
    <Card title={title} body={body}><Switch label={title} checked={checked} onChange={onChange} /></Card>

  return <Sided title={t('views.settings')} tab={page} onTab={id => setPage(id as Page)}
    tabs={Object.fromEntries(pages.map(id => [id, id === 'experiences' ? t('desktop:mshell.title') : id === 'recovery' || id === 'ending' ? t(`desktop:settings.pages.${id}`) : t(`settings.pages.${id}`)]))}>
    <h2>{page === 'experiences' || page === 'recovery' || page === 'ending' ? t(`desktop:settings.pages.${page}`) : t(`settings.pages.${page}`)}</h2>
    {page === 'general' && <>
      <Card title={t('settings.console')} body={deviceName} /><Card title={t('settings.account')} body={userAccount?.kind === 'local' ? userAccount.displayName : userAccount?.email} />
      <Card title={t('guide.volume')}><Slider label={t('guide.volume')} value={volume} onChange={value => desktop.update({ volume: value })} /></Card>
      {toggle(t('settings.sounds'), state.sounds, sounds => state.update({ sounds }))}
      {toggle(t('settings.chime'), state.chime, chime => state.update({ chime }), t('settings.chimeBody'))}
    </>}
    {page === 'personalization' && <>
      <div className="sc-backgrounds">{backgroundIds.map(id => <button key={id} type="button" aria-pressed={state.background === id} onClick={() => state.update({ background: id })}>
        <img src={background(id, '-thumbnail')} alt="" />{t(`settings.backgrounds.${id}`)}</button>)}</div>
      <Card title={t('settings.color')}><span className="sc-accents">{accents.map((color, index) => <button key={color} type="button" style={{ background: color }} aria-label={`${t('settings.color')} ${index + 1}`}
        aria-pressed={state.accent === color} onClick={() => state.update({ accent: color })} />)}</span></Card>
      {toggle(t('desktop:settings.transparency'), preferences.transparency, on => setPreference('transparency', on), t('desktop:settings.transparencyBody'))}
    </>}
    {page === 'accessories' && <>
      <div className="sc-tester"><ControllerArt /><p>{t(pads.length ? 'accessories.test' : 'accessories.none')}</p></div>
      {pads.map(pad => <Accessory key={`${pad.index}${pad.id}`} pad={pad} />)}
      <p>{t('accessories.keyboard')}</p>
    </>}
    {page === 'network' && <NetworkList />}
    {page === 'video' && <>
      <Card title={t('settings.resolution')} body="4K UHD · 120 Hz" />
      <Card title={t('settings.brightness')}><Slider label={t('settings.brightness')} value={brightness} min={20} onChange={value => desktop.update({ brightness: value })} /></Card>
      {videoModes.map(id => <div key={id}>{toggle(t(`settings.video.${id}`), state.video[id], on => state.update({ video: { ...state.video, [id]: on } }))}</div>)}
      <p>{t('settings.videoNote')}</p>
    </>}
    {page === 'power' && <>
      {toggle(t('settings.dim'), state.sleep, sleep => state.update({ sleep }), t('settings.dimBody'))}
      <Card title={t('settings.autoOff')}><select value={state.autoOff} aria-label={t('settings.autoOff')} onChange={event => state.update({ autoOff: Number(event.target.value) })}>
        <option value={0}>{t('settings.never')}</option>{[1, 2, 6].map(hours => <option key={hours} value={hours * 60}>{t('settings.hours', { count: hours })}</option>)}</select></Card>
      <div data-restart="ask"><Card title={t('guide.restart')} onClick={() => powerShell('restart')} /></div><Card title={t('guide.off')} onClick={() => powerShell('shutdown')} />
    </>}
    {page === 'accessibility' && <>
      {toggle(t('desktop:settings.motion'), preferences.motion !== 'reduced', on => setPreference('motion', on ? 'full' : 'reduced'))}
      <Card title={t('settings.control')} body={t('accessories.keyboard')} />
    </>}
    {page === 'experiences' && <ExperiencesPage />}
    {page === 'recovery' && <RecoveryPage />}
    {page === 'ending' && <EndingPage />}
    {page === 'about' && <>
      <Card title={t('desktop:settings.edition')} body={`${systemInfo.product} · Scarlett`} /><Card title={t('settings.build')} body={systemInfo.build} />
      <p>{t('settings.notice')}</p><p>{t('desktop:winver.about')}</p><p>{t('desktop:winver.trademark')}</p>
    </>}
  </Sided>
}
