import {
  Checkmark24Regular,
  Cloud24Regular,
  Desktop24Regular,
  Games24Regular,
  Globe24Regular,
  Library24Regular,
  StarAdd24Regular,
  XboxController24Filled,
} from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { useOOBEStore } from '../../core/oobe.store'
import { AccountScreenLayout } from '../account/AccountScreenLayout'
import { DisclosureLink } from './DisclosureLink'
import { FeatureList } from './FeatureList'

import './services.css'

/* Prices shown in the 2023 concept. Nothing is ever charged. */
const PRICES = {
  microsoft365: '$289,999 COP',
  gamePass: '$59,900 COP',
} as const

const officeFeatures = ['apps', 'share', 'anywhere'] as const

const gamePassFeatures = [
  { id: 'pc', Icon: Desktop24Regular },
  { id: 'dayOne', Icon: StarAdd24Regular },
  { id: 'eaPlay', Icon: Library24Regular },
] as const

export function OneDriveScreen() {
  const { t } = useTranslation('oobe')
  const { setServices, next, back } = useOOBEStore.getState()

  function choose(oneDriveBackup: boolean) {
    setServices({ oneDriveBackup })
    next()
  }

  return (
    <AccountScreenLayout
      illustration="oneDrive"
      fallback={<Cloud24Regular />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        primary: {
          label: t('actions.next'),
          onClick: () => choose(true),
        },
      }}
    >
      <h1>{t('oneDrive.title')}</h1>
      <p>{t('oneDrive.description')}</p>
      <p>
        <button
          type="button"
          className="wcos-oobe-link"
          onClick={() => choose(false)}
        >
          {t('oneDrive.onlyThisPc')}
        </button>
      </p>
      <p>
        <DisclosureLink
          label={t('services.privacyStatement')}
          notice={t('oneDrive.notice')}
        />
      </p>
    </AccountScreenLayout>
  )
}

export function EdgeDataScreen() {
  const { t } = useTranslation('oobe')
  const { setServices, next } = useOOBEStore.getState()

  function choose(edgeImport: boolean) {
    setServices({ edgeImport })
    next()
  }

  return (
    <AccountScreenLayout
      illustration="edgeData"
      fallback={<Globe24Regular />}
      actions={{
        secondary: {
          label: t('edgeData.notNow'),
          onClick: () => choose(false),
        },
        primary: {
          label: t('services.accept'),
          onClick: () => choose(true),
        },
      }}
    >
      <h1>{t('edgeData.title')}</h1>
      <p>{t('edgeData.description')}</p>
      <p>
        <DisclosureLink
          label={t('services.learnMore')}
          notice={t('edgeData.notice')}
        />
      </p>
    </AccountScreenLayout>
  )
}

export function Microsoft365Screen() {
  const { t } = useTranslation('oobe')
  const { next, back } = useOOBEStore.getState()

  return (
    <AccountScreenLayout
      illustration="microsoft365"
      fallback={<Cloud24Regular />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        secondary: {
          label: t('microsoft365.decline'),
          onClick: () => { next() },
        },
        primary: {
          label: t('services.continue'),
          onClick: () => { next() },
        },
      }}
    >
      <h1>{t('microsoft365.title')}</h1>

      <FeatureList
        features={officeFeatures.map(id => ({
          id,
          icon: <Checkmark24Regular />,
          title: t(`microsoft365.items.${id}.title`),
          description: t(`microsoft365.items.${id}.description`),
        }))}
      />

      <p className="wcos-oobe-notice">{t('services.noCharge')}</p>
      <p>{t('microsoft365.terms', { price: PRICES.microsoft365 })}</p>
      <p>
        <DisclosureLink
          label={t('microsoft365.productKey')}
          notice={t('microsoft365.productKeyNotice')}
        />
      </p>
    </AccountScreenLayout>
  )
}

export function GamePassScreen() {
  const { t } = useTranslation('oobe')
  const { next, back } = useOOBEStore.getState()

  return (
    <AccountScreenLayout
      illustration="gamePass"
      fallback={<Games24Regular />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        secondary: {
          label: t('gamePass.skip'),
          onClick: () => { next() },
        },
        primary: {
          label: t('gamePass.join', { price: PRICES.gamePass }),
          onClick: () => { next() },
        },
      }}
    >
      <h1>{t('gamePass.title')}</h1>

      <div className="wcos-oobe-game-pass" aria-hidden="true">
        <XboxController24Filled />
        GAME PASS
      </div>

      <FeatureList
        features={gamePassFeatures.map(({ id, Icon }) => ({
          id,
          icon: <Icon />,
          title: t(`gamePass.items.${id}.title`),
          description: t(`gamePass.items.${id}.description`),
        }))}
      />

      <p className="wcos-oobe-notice">{t('services.noCharge')}</p>
      <p>{t('gamePass.terms')}</p>
    </AccountScreenLayout>
  )
}
