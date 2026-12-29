import {
  ArrowCounterclockwise24Regular,
  Cloud24Regular,
  DesignIdeas24Regular,
  Games24Regular,
  DocumentText24Regular,
  Globe24Regular,
  Keyboard24Regular,
  Phone24Regular,
} from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import boardArtwork from '../../../../assets/shells/aruba/wallpapers/wave-thumbnail.webp'
import headsetArtwork from '../../../../assets/shells/oasis/places/loft-thumbnail.webp'
import deviceArtwork from '../../../../assets/shells/kiosk/wallpapers/cloud-thumbnail.webp'
import consoleArtwork from '../../../../assets/shells/scarlett/wallpapers/emerald-thumbnail.webp'
import { useSystemStore } from '../../../../core/state/system.store'
import { useOOBEStore } from '../../core/oobe.store'
import { optionalStepsOf } from '../../core/oobe.types'
import { AccountScreenLayout } from '../account/AccountScreenLayout'

import './services.css'

const icons = {
  restore: ArrowCounterclockwise24Regular,
  personalization: DesignIdeas24Regular,
  'phone-link': Phone24Regular,
  'edge-data': Globe24Regular,
  'game-pass': Games24Regular,
  onedrive: Cloud24Regular,
  'microsoft-365': DocumentText24Regular,
  'additional-keyboard': Keyboard24Regular,
} as const

/* Own screen of WCOS: a shared board or a console do not need the steps of a personal
   computer, but whoever wants them can still have them. */
export function OptionalStepsScreen() {
  const { t } = useTranslation('oobe')
  const shell = useSystemStore(state => state.setupEdition.installationTarget) ?? 'aruba'
  const steps = optionalStepsOf[shell] ?? []
  const context = shell === 'scarlett' ? 'console' : shell === 'kiosk' ? 'device' : shell === 'oasis' ? 'headset' : undefined
  const artwork = shell === 'scarlett' ? consoleArtwork : shell === 'kiosk' ? deviceArtwork : shell === 'oasis' ? headsetArtwork : boardArtwork
  const chosen = useOOBEStore(state => state.optionalSteps) ?? []
  const { setOptionalSteps, next, back } = useOOBEStore.getState()

  return (
    <AccountScreenLayout
      visual={
        <div className="wcos-oobe-illustration wcos-oobe-board" aria-hidden="true">
          <div><img src={artwork} alt="" /><i /><i /><i /></div>
        </div>
      }
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        primary: {
          label: t(chosen.length ? 'actions.next' : 'optionalSteps.none'),
          onClick: () => { next() },
        },
      }}
    >
      <h1>{t('optionalSteps.title')}</h1>
      <p>{t('optionalSteps.description', { context })}</p>

      <div
        className="wcos-oobe-interests"
        role="group"
        aria-label={t('optionalSteps.title')}
      >
        {steps.map(id => {
          const Icon = icons[id]

          return (
            <label key={id} className="wcos-oobe-interest">
              <Icon aria-hidden="true" />
              <span>
                <strong>{t(`optionalSteps.items.${id}.title`)}</strong>
                <small>{t(`optionalSteps.items.${id}.description`)}</small>
              </span>
              <input
                type="checkbox"
                checked={chosen.includes(id)}
                onChange={event => setOptionalSteps(steps.filter(item =>
                  item === id ? event.target.checked : chosen.includes(item)))}
              />
            </label>
          )
        })}
      </div>
    </AccountScreenLayout>
  )
}
