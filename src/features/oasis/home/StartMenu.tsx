import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft20Regular, ArrowMaximize24Regular, Battery1024Regular, Camera24Regular, ChevronRight20Regular, HeadsetVr24Regular, LockClosed20Regular, Mic24Regular,
  Power20Regular, Record24Filled, Speaker224Regular, SpeakerMute24Regular, Video24Regular, Wifi124Regular, WifiOff24Regular, WindowMultipleSwap20Regular,
} from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { useShellClock, useShellNetwork } from '../../shell/core/shell.hooks'
import { oasisIcon } from '../core/oasis.assets'
import { oasisAppIds, useOasisStore } from '../core/oasis.store'
import { openApp } from '../core/open'
import { canListen, listen } from '../core/voice'
import { useFollow } from '../world/anchors'
import { stage } from '../world/stage'
import { canRecord, takePhoto, toggleVideo } from '../xr/capture'
import { enterHeadset } from '../xr/session'

/* Start of HoloLens 2 with Fluent 2: it floats before the visitor. */
export function StartMenu() {
  const { t } = useTranslation(['oasis', 'desktop'])
  const element = useFollow<HTMLElement>('start', { distance: 1.42, slack: .34 })
  const first = useRef<HTMLButtonElement>(null)
  const { clock } = useShellClock()
  const network = useShellNetwork()
  const account = useSystemStore(state => state.userAccount)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const language = useSystemStore(state => state.preferences.displayLanguage)
  const volume = useDesktopStore(state => state.volume)
  const { start, recording, listening, headset } = useOasisStore()
  const { set } = useOasisStore.getState()
  const [power, setPower] = useState(false)
  const all = start === 'all'

  useEffect(() => { if (!stage.worn) first.current?.focus({ preventScroll: true }) }, [])

  const leave = (action: () => void) => () => { set({ start: 'closed' }); stage.leave(); action() }
  const status = (icon: ReactNode, title: string, text: string, action: () => void, on?: boolean) =>
    <button type="button" title={title} aria-label={`${title}: ${text}`} aria-pressed={on} onClick={action}>{icon}<small>{text}</small></button>
  const apps = all ? [...oasisAppIds].sort((a, b) => t(`apps.${a}`).localeCompare(t(`apps.${b}`), language)) : oasisAppIds

  return (
    <section ref={element} className="oa-panel oa-start" role="dialog" aria-label={t('desktop:start.title', { defaultValue: t('start.title') })}>
      <button type="button" className="oa-avatar" aria-label={t('settings.pages.account')} onClick={() => openApp('settings', { page: 'account' })}>
        <img src={picture ?? defaultPicture} alt="" draggable={false} /></button>
      <header><time>{clock}</time><strong>{account?.displayName}</strong><span>100 %<Battery1024Regular /></span></header>
      <div className="oa-statuses">
        {status(network.connection ? <Wifi124Regular /> : <WifiOff24Regular />, t('start.network'), network.name ?? t('start.offline'), () => openApp('settings', { page: 'system' }))}
        {status(<Mic24Regular />, t('voice.title'), t(!canListen() ? 'voice.missing' : listening ? 'voice.on' : 'voice.off'),
          () => canListen() ? listen(language, key => t(key)) : openApp('settings', { page: 'voice' }), listening)}
        {status(volume ? <Speaker224Regular /> : <SpeakerMute24Regular />, t('start.volume'), String(volume), () => openApp('settings', { page: 'system' }))}
      </div>
      {all && <button type="button" className="oa-back" onClick={() => set({ start: 'pinned' })}><ArrowLeft20Regular />{t('start.pinned')}</button>}
      <div className={all ? 'oa-all' : 'oa-tiles'} key={start}>
        {apps.map((id, i) => <button key={id} ref={i ? undefined : first} type="button" onClick={() => openApp(id)}><img src={oasisIcon(id)} alt="" draggable={false} /><span>{t(`apps.${id}`)}</span></button>)}
      </div>
      <footer>
        <button type="button" title={t('start.photo')} aria-label={t('start.photo')} onClick={() => { set({ start: 'closed' }); void takePhoto().then(done => { useOasisStore.getState().tell(done ? 'photos.kept' : 'photos.failed') }) }}><Camera24Regular /></button>
        {canRecord() && <button type="button" data-recording={recording} title={t(recording ? 'start.stop' : 'start.video')} aria-label={t(recording ? 'start.stop' : 'start.video')}
          onClick={() => { set({ start: 'closed' }); toggleVideo() }}>{recording ? <Record24Filled /> : <Video24Regular />}</button>}
        {headset === 'none' ? <button type="button" title={t('start.fullScreen')} aria-label={t('start.fullScreen')}
          onClick={() => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined) }}><ArrowMaximize24Regular /></button>
          : <button type="button" data-headset title={t(`headset.${headset === 'inside' ? 'leave' : 'enter'}`)} aria-label={t(`headset.${headset === 'inside' ? 'leave' : 'enter'}`)}
            onClick={() => { if (headset === 'inside') stage.leave(); else { set({ start: 'closed' }); void enterHeadset('immersive-vr') } }}><HeadsetVr24Regular /></button>}
      </footer>
      <aside>
        {!all && <button type="button" onClick={() => set({ start: 'all' })}>{t('start.all')}<ChevronRight20Regular /></button>}
        <button type="button" onClick={leave(() => useMShellUI.getState().open('overview'))}><WindowMultipleSwap20Regular />{t('desktop:mshell.title')}</button>
        <button type="button" onClick={leave(() => useSystemStore.getState().lockShell())}><LockClosed20Regular />{t('start.lock')}</button>
        <button type="button" aria-expanded={power} onClick={() => setPower(!power)}><Power20Regular />{t('desktop:access.power')}</button>
        {power && <span>
          <button type="button" data-restart="ask" onClick={leave(() => useSystemStore.getState().powerShell('restart'))}>{t('desktop:power.restart.label')}</button>
          <button type="button" onClick={leave(() => useSystemStore.getState().powerShell('shutdown'))}>{t('desktop:power.shutdown.label')}</button></span>}
      </aside>
    </section>
  )
}
