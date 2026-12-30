import { useTranslation } from 'react-i18next'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { Card } from '../../shell/apps/SettingsCard'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { systemInfo } from '../../shell/core/system-info'
import { Slider, Switch } from '../../shell/desktop/controls'
import { NetworkList } from '../../shell/desktop/NetworkList'
import { useMShellUI } from '../../mshell/mshell.ui'
import { EndingPage } from '../../ending/EndingPage'
import { RecoveryPage } from '../../recovery/RecoveryPage'
import { placeIds, placePicture } from '../core/oasis.assets'
import { useOasisStore } from '../core/oasis.store'
import { useOasisSetup } from '../core/oasis.setup'
import { canListen, listen } from '../core/voice'
import { stage } from '../world/stage'
import { enterHeadset, headsetReport, startPractice, useHeadsetSupport } from '../xr/session'

const pages = ['space', 'system', 'voice', 'headset', 'account', 'recovery', 'about', 'ending'] as const
const orders = ['start', 'app', 'follow', 'close', 'photo', 'video', 'lock'] as const

export function SettingsApp() {
  const { t } = useTranslation(['oasis', 'desktop'])
  const { space, settingsPage: page, sounds, lean, listening } = useOasisStore()
  const { set } = useOasisStore.getState()
  const { volume, brightness, update } = useDesktopStore()
  const { preferences, deviceName, userAccount, setPreference } = useSystemStore()
  const { calibrated } = useOasisSetup()
  const { vr, ar } = useHeadsetSupport()
  const toggle = (key: string, checked: boolean, onChange: (on: boolean) => void) =>
    <Card title={t(`settings.${key}`)} body={t(`settings.${key}Body`)}><Switch label={t(`settings.${key}`)} checked={checked} onChange={onChange} /></Card>
  return <div className="oa-split oa-settings">
    <nav aria-label={t('apps.settings')}>{pages.map(id => <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => set({ settingsPage: id })}>{t(id === 'recovery' || id === 'ending' ? `desktop:settings.pages.${id}` : `settings.pages.${id}`)}</button>)}</nav>
    <section key={page}><h2>{t(page === 'recovery' || page === 'ending' ? `desktop:settings.pages.${page}` : `settings.pages.${page}`)}</h2>
      {page === 'space' && <><p>{t('settings.spaceIntro')}</p>
        <div className="oa-places">{placeIds.map(id => <button key={id} type="button" aria-pressed={space === id} onClick={() => set({ space: id })}><img src={placePicture(id, '-thumbnail')} alt="" draggable={false} />{t(`places.${id}`)}</button>)}</div>
        {toggle('camera', space === 'camera', on => set({ space: on ? 'camera' : 'loft' }))}
        <Card title={t('settings.scan')} body={t('settings.scanBody')} onClick={() => stage.scan([0, -1, 0], true)} />
        {toggle('lean', lean, on => set({ lean: on }))}</>}
      {page === 'system' && <>
        <Card title={t('start.volume')}><Slider label={t('start.volume')} value={volume} onChange={value => update({ volume: value })} /></Card>
        <Card title={t('settings.brightness')}><Slider label={t('settings.brightness')} value={brightness} min={20} onChange={value => update({ brightness: value })} /></Card>
        {toggle('sounds', sounds, on => set({ sounds: on }))}
        <Card title={t('desktop:settings.motion')} body={t('desktop:settings.motionBody')}><Switch label={t('desktop:settings.motion')} checked={preferences.motion !== 'reduced'} onChange={on => setPreference('motion', on ? 'full' : 'reduced')} /></Card>
        <h3>{t('start.network')}</h3><NetworkList /></>}
      {page === 'voice' && <><p>{t(canListen() ? 'settings.voiceIntro' : 'voice.missingBody')}</p>
        {canListen() && toggle('listen', listening, () => listen(preferences.displayLanguage, key => t(key)))}
        <ul className="oa-orders">{orders.map(id => <li key={id}><q>{t(`voice.orders.${id}`)}</q></li>)}</ul></>}
      {page === 'headset' && <><p>{t(vr || ar ? 'headset.found' : 'headset.none')}</p>
        <p className="oa-actions">{vr && <button type="button" data-primary onClick={() => { void enterHeadset('immersive-vr') }}>{t('headset.enter')}</button>}
          {ar && <button type="button" onClick={() => { void enterHeadset('immersive-ar') }}>{t('headset.enterRoom')}</button>}
          <button type="button" onClick={startPractice}>{t('headset.practice')}</button></p>
        <h3>{t('headset.how')}</h3><ol>{[1, 2, 3].map(n => <li key={n}>{t(`headset.step${n}`)}</li>)}</ol>
        <h3>{t('headset.controls')}</h3><p>{t('headset.controlsBody')}</p><p>{t('headset.untested')}</p></>}
      {page === 'account' && <><Card icon={<img className="oa-face" src={preferences.accountPicture ?? defaultPicture} alt="" />} title={userAccount?.displayName ?? ''} body={userAccount?.kind === 'local' ? t('access.local') : userAccount?.email} />
        <Card title={t('start.lock')} onClick={() => useSystemStore.getState().lockShell()} /></>}
      {page === 'recovery' && <RecoveryPage />}
      {page === 'ending' && <EndingPage />}
      {page === 'about' && <><Card title={t('settings.device')} body={deviceName} /><Card title={t('desktop:settings.edition')} body={`${systemInfo.product} · Oasis`} /><Card title={t('desktop:settings.build')} body={systemInfo.build} />
        <Card title={t('settings.calibration')} body={t(calibrated ? 'settings.calibrated' : 'settings.notCalibrated')} />
        <Card title={t('desktop:mshell.title')} onClick={() => { stage.leave(); useMShellUI.getState().open('overview') }} />
        <details><summary>{t('feedback.report')}</summary><pre>{headsetReport()}</pre></details>
        <p>{t('settings.notice')}</p><p>{t('desktop:winver.about')}</p><p>{t('desktop:winver.trademark')}</p></>}
    </section>
  </div>
}
