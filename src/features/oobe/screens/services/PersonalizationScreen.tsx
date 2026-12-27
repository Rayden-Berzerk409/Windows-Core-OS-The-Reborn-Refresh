import {
  Briefcase24Regular,
  DesignIdeas24Regular,
  Games24Regular,
  MoviesAndTv24Regular,
  Notebook24Regular,
  PeopleCommunity24Regular,
} from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { useOOBEStore } from '../../core/oobe.store'
import { usageInterestIds, type UsageInterestId } from '../../core/oobe.types'
import { AccountScreenLayout } from '../account/AccountScreenLayout'
import { DisclosureLink } from './DisclosureLink'

import './services.css'

const icons = {
  entertainment: MoviesAndTv24Regular,
  gaming: Games24Regular,
  school: Notebook24Regular,
  creativity: DesignIdeas24Regular,
  business: Briefcase24Regular,
  family: PeopleCommunity24Regular,
} as const

export function PersonalizationScreen() {
  const { t } = useTranslation('oobe')
  const interests = useOOBEStore(state => state.services.interests)
  const { setServices, next, back } = useOOBEStore.getState()

  function toggle(id: UsageInterestId, selected: boolean) {
    setServices({
      interests: usageInterestIds.filter(item =>
        item === id ? selected : interests.includes(item)),
    })
  }

  return (
    <AccountScreenLayout
      illustration="personalization"
      fallback={<DesignIdeas24Regular />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        secondary: {
          label: t('services.skip'),
          onClick: () => {
            setServices({ interests: [] })
            next()
          },
        },
        primary: {
          label: t('services.accept'),
          disabled: interests.length === 0,
          onClick: () => { next() },
        },
      }}
    >
      <h1>{t('personalization.title')}</h1>
      <p>
        {t('personalization.description')}{' '}
        <DisclosureLink
          label={t('services.learnMore')}
          notice={t('personalization.notice')}
        />
      </p>

      <div
        className="wcos-oobe-interests"
        role="group"
        aria-label={t('personalization.title')}
      >
        {usageInterestIds.map(id => {
          const Icon = icons[id]

          return (
            <label key={id} className="wcos-oobe-interest">
              <Icon aria-hidden="true" />
              <span>
                <strong>{t(`personalization.items.${id}.title`)}</strong>
                <small>{t(`personalization.items.${id}.description`)}</small>
              </span>
              <input
                type="checkbox"
                checked={interests.includes(id)}
                onChange={event => toggle(id, event.target.checked)}
              />
            </label>
          )
        })}
      </div>
    </AccountScreenLayout>
  )
}
