import {
  DocumentText24Regular,
  LaptopSettings24Regular,
  LockClosed24Regular,
  MailTemplate24Regular,
  PersonAvailable24Regular,
  ShieldCheckmark24Regular,
} from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { useOOBEStore } from '../../core/oobe.store'
import { AccountScreenLayout } from '../account/AccountScreenLayout'
import { FeatureList } from './FeatureList'

import './services.css'

const benefits = [
  { id: 'mail', Icon: MailTemplate24Regular },
  { id: 'setup', Icon: LaptopSettings24Regular },
  { id: 'security', Icon: ShieldCheckmark24Regular },
  { id: 'privacy', Icon: LockClosed24Regular },
  { id: 'personal', Icon: PersonAvailable24Regular },
  { id: 'office', Icon: DocumentText24Regular },
] as const

export function AccountBenefitsScreen() {
  const { t } = useTranslation('oobe')

  return (
    <AccountScreenLayout
      illustration="account"
      fallback={<PersonAvailable24Regular />}
      actions={{
        primary: {
          label: t('benefits.action'),
          onClick: () => { useOOBEStore.getState().next() },
        },
      }}
    >
      <h1>{t('benefits.title')}</h1>
      <p>{t('benefits.description')}</p>

      <FeatureList
        features={benefits.map(({ id, Icon }) => ({
          id,
          icon: <Icon />,
          title: t(`benefits.items.${id}.title`),
          description: t(`benefits.items.${id}.description`),
        }))}
      />
    </AccountScreenLayout>
  )
}
