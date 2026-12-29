import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Accessibility20Regular, Airplane20Regular, ArrowRotateClockwise20Regular,
  BatteryCharge20Filled, BatterySaver20Regular, Bluetooth20Regular, BrightnessHigh20Regular,
  CastMultiple20Regular, ChevronLeft20Regular, ChevronRight20Regular, DarkTheme20Regular,
  Edit20Regular, Keyboard20Regular, Live20Regular, Power20Regular, Settings20Regular,
  Share20Regular, Speaker220Regular, SpeakerMute20Regular, WeatherMoon20Regular,
  Wifi120Regular, WifiOff20Regular, WindowMultiple20Regular,
} from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useDesktopStore } from '../core/desktop.store'
import type { QuickToggleId } from '../core/desktop.types'
import { playVolumeSample } from '../core/sound'
import { useShellNetwork } from '../core/shell.hooks'
import { Slider, Switch } from './controls'
import { NetworkList } from './NetworkList'
import { PowerOptions } from './PowerOptions'

type Page = 'network' | 'accessibility' | 'keyboard'

export function QuickPanel({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('desktop')
  const network = useShellNetwork()
  const toggles = useDesktopStore(state => state.toggles)
  const volume = useDesktopStore(state => state.volume)
  const brightness = useDesktopStore(state => state.brightness)
  const { toggle, update, open } = useDesktopStore.getState()
  const preferences = useSystemStore(state => state.preferences)
  const setPreference = useSystemStore(state => state.setPreference)
  const extraLayouts = useSystemStore(state => state.installedShellSession?.additionalKeyboardLayouts)
  const [page, setPage] = useState<Page | null>(null)
  const [power, setPower] = useState(false)
  const layouts = [...new Set([preferences.keyboardLayout, ...(extraLayouts ?? [])])].sort()

  function airplane() {
    if (!toggles.airplane) network.leave()
    toggle('airplane')
  }

  const tile = (id: QuickToggleId, icon: ReactNode, onClick = () => toggle(id)) => (
    <div key={id} className="x10-tile">
      <button type="button" aria-pressed={toggles[id]} aria-label={t(`quick.${id}`)} onClick={onClick}>{icon}</button>
      <span>{t(id === 'bluetooth' ? toggles.bluetooth ? 'quick.bluetoothOn' : 'quick.bluetoothOff' : `quick.${id}`)}</span>
    </div>
  )
  const link = (id: 'accessibility' | 'keyboard', icon: ReactNode) => (
    <div className="x10-tile">
      <button type="button" aria-label={t(`quick.${id}`)} onClick={() => setPage(id)}>{icon}<ChevronRight20Regular /></button>
      <span>{t(`quick.${id}`)}</span>
    </div>
  )
  const disabled = (id: 'batterySaver' | 'rotation', icon: ReactNode) => (
    <div className="x10-tile" data-kind={id}>
      <button type="button" disabled aria-label={t(`quick.${id}`)}>{icon}</button>
      <span>{t(`quick.${id}`)}</span>
    </div>
  )

  return (
    <section className="x10-quick" aria-label={t('taskbar.status')}>
      {page ? <div className="x10-quick-page">
        <header>
          <button type="button" aria-label={t('window.back')} onClick={() => setPage(null)}><ChevronLeft20Regular /></button>
          <h2>{t(page === 'network' ? 'network.wifi' : `quick.${page}`)}</h2>
        </header>
        {page === 'network' && <NetworkList />}
        {page === 'accessibility' && <>
          <Switch label={t('settings.motion')} checked={preferences.motion !== 'reduced'}
            onChange={checked => setPreference('motion', checked ? 'full' : 'reduced')} />
          <Switch label={t('settings.transparency')} checked={preferences.transparency}
            onChange={checked => setPreference('transparency', checked)} />
        </>}
        {page === 'keyboard' && <div className="x10-networks">
          {layouts.map(layout => (
            <button key={layout} type="button" data-connected={layout === preferences.keyboardLayout}
              onClick={() => setPreference('keyboardLayout', layout)}>
              <Keyboard20Regular /><span>{t(`keyboards.${layout}`)}</span>
            </button>
          ))}
        </div>}
      </div> : <>
        <div className="x10-tiles">
          <div className="x10-tile">
            <div className="x10-tile-split" data-on={!!network.connection}>
              <button type="button" aria-pressed={!!network.connection} disabled={network.busy}
                aria-label={t('network.wifi')}
                onClick={() => network.connection ? network.leave() : network.join()}>
                {network.connection ? <Wifi120Regular /> : <WifiOff20Regular />}
              </button>
              <button type="button" aria-label={t('network.manage')} onClick={() => setPage('network')}><ChevronRight20Regular /></button>
            </div>
            <span>{network.name ?? t(network.busy ? 'network.connecting' : 'network.wifi')}</span>
          </div>
          {tile('bluetooth', <Bluetooth20Regular />)}
          {tile('airplane', <Airplane20Regular />, airplane)}
          {disabled('batterySaver', <BatterySaver20Regular />)}
          {tile('focus', <WeatherMoon20Regular />)}
          {link('accessibility', <Accessibility20Regular />)}
          {tile('cast', <CastMultiple20Regular />)}
          {link('keyboard', <Keyboard20Regular />)}
          {tile('hotspot', <Live20Regular />)}
          {tile('nearby', <Share20Regular />)}
          {tile('nightLight', <DarkTheme20Regular />)}
          {tile('project', <WindowMultiple20Regular />)}
          {disabled('rotation', <ArrowRotateClockwise20Regular />)}
        </div>
        <div className="x10-quick-slider">
          <BrightnessHigh20Regular />
          <Slider label={t('quick.brightness')} min={20} value={brightness} onChange={value => update({ brightness: value })} />
        </div>
        <div className="x10-quick-slider">
          <button type="button" aria-label={t('quick.mute')} onClick={() => update({ volume: volume ? 0 : 63 })}>
            {volume ? <Speaker220Regular /> : <SpeakerMute20Regular />}
          </button>
          <Slider label={t('quick.volume')} value={volume} onChange={value => update({ volume: value })}
            onCommit={playVolumeSample} />
          <button type="button" aria-label={t('settings.pages.sound')}
            onClick={() => { open('settings', 'sound'); onClose() }}><ChevronRight20Regular /></button>
        </div>
      </>}
      <footer>
        <span><BatteryCharge20Filled />100%</span>
        <button type="button" aria-label={t('access.power')} title={t('access.power')} aria-expanded={power}
          onClick={() => setPower(!power)}><Power20Regular /></button>
        <button type="button" aria-label={t('settings.pages.personalization')} title={t('settings.pages.personalization')}
          onClick={() => { open('settings', 'personalization'); onClose() }}><Edit20Regular /></button>
        <button type="button" aria-label={t('apps.settings')} title={t('apps.settings')}
          onClick={() => { open('settings'); onClose() }}><Settings20Regular /></button>
        {power && <PowerOptions onChoose={confirming => { setPower(false); update({ confirming }) }}
          onExperience={() => { onClose(); useMShellUI.getState().open('overview') }} />}
      </footer>
    </section>
  )
}
