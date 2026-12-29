import {
  ArrowCounterclockwise24Regular,
  DesignIdeas24Regular,
  Games24Regular,
  Globe24Regular,
  Phone24Regular,
} from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import boardArtwork from '../../../../assets/shells/aruba/wallpapers/wave-thumbnail.webp'
import { useOOBEStore } from '../../core/oobe.store'
import { optionalStepIds } from '../../core/oobe.types'
import { AccountScreenLayout } from '../account/AccountScreenLayout'

import './services.css'

const icons = {
  restore: ArrowCounterclockwise24Regular,
  personalization: DesignIdeas24Regular,
  'phone-link': Phone24Regular,
  'edge-data': Globe24Regular,
  'game-pass': Games24Regular,
} as const

/* Own screen of WCOS: a shared board does not need the steps of a personal
   computer, but whoever wants them can still have them. */
export function OptionalStepsScreen() {
  const { t } = useTranslation('oobe')
  const chosen = useOOBEStore(state => state.optionalSteps) ?? []
  const { setOptionalSteps, next, back } = useOOBEStore.getState()

  return (
    <AccountScreenLayout
      visual={
        <div className="wcos-oobe-illustration wcos-oobe-board" aria-hidden="true">
          <div><img src={boardArtwork} alt="" /><i /><i /><i /></div>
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
      <p>{t('optionalSteps.description')}</p>

      <div
        className="wcos-oobe-interests"
        role="group"
        aria-label={t('optionalSteps.title')}
      >
        {optionalStepIds.map(id => {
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
                onChange={event => setOptionalSteps(optionalStepIds.filter(item =>
                  item === id ? event.target.checked : chosen.includes(item)))}
              />
            </label>
          )
        })}
      </div>
    </AccountScreenLayout>
  )
}
