import { useTranslation } from 'react-i18next'
import { DeviceMeetingRoom24Regular, Lightbulb24Regular, MusicNote224Regular, Print24Regular, WeatherPartlyCloudyDay24Regular } from '@fluentui/react-icons'

import { orderDevice } from '../core/device'
import { kioskIcon } from '../core/kiosk.assets'
import { useKioskStore } from '../core/kiosk.store'

const apps = ['edge', 'github', 'update', 'mnist'] as const
const samples = [['radio', MusicNote224Regular], ['weather', WeatherPartlyCloudyDay24Regular], ['printer', Print24Regular], ['signage', DeviceMeetingRoom24Regular]] as const

export function AppsPage() {
  const { t } = useTranslation('kiosk')
  const running = useKioskStore(state => state.running)
  const startup = useKioskStore(state => state.startup)
  const led = useKioskStore(state => state.led)
  const { open } = useKioskStore.getState()

  return <>
    <h1>{t('pages.apps')}</h1>
    <div className="ki-tiles">{apps.map(id => <button key={id} type="button" onClick={() => open(id)}>
      <img src={kioskIcon(id)} alt="" /><strong>{t(`apps.${id}`)}</strong><span>{t(`appsPage.${id}`)}</span>
      <small>{[running.includes(id) && t('appsPage.running'), startup === id && t('appsPage.startup')].filter(Boolean).join(' · ')}</small></button>)}
    </div>
    <h2>{t('appsPage.samples')}</h2>
    <p>{t('appsPage.samplesBody')}</p>
    <div className="ki-samples">
      <button type="button" aria-pressed={led.on} onClick={() => orderDevice({ do: 'led', on: !led.on, interval: led.interval })}>
        <Lightbulb24Regular /><span><strong>Blinky</strong><small>{t(led.on ? 'appsPage.blinkOn' : 'appsPage.blinkOff', { value: led.interval })}</small></span></button>
      {samples.map(([id, Icon]) => <article key={id}><Icon /><span><strong>{t(`appsPage.sample.${id}`)}</strong><small>{t('appsPage.only')}</small></span></article>)}
    </div>
  </>
}
