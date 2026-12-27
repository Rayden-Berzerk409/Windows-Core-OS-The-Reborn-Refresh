import { useId } from 'react'
import {
  Briefcase24Regular,
  Home24Regular,
  PersonAccounts24Regular,
} from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { useOOBEStore } from '../../core/oobe.store'
import { AccountScreenLayout } from './AccountScreenLayout'

const options = [
  { kind: 'microsoft', Icon: Home24Regular },
  { kind: 'work', Icon: Briefcase24Regular },
] as const

export function UsageTypeScreen() {
  const { t } = useTranslation('oobe')
  const group = useId()
  const kind = useOOBEStore(state => state.account.kind)
  const canGoBack = useOOBEStore(state => state.history.length > 0)
  const { setAccountDraft, next, back } = useOOBEStore.getState()

  return (
    <AccountScreenLayout
      illustration="usageType"
      fallback={<PersonAccounts24Regular />}
      actions={{
        back: canGoBack
          ? { label: t('actions.back'), onClick: () => { back() } }
          : undefined,
        primary: { label: t('actions.next'), onClick: () => { next() } },
      }}
    >
      <h1>{t('usageType.title')}</h1>

      <div
        className="wcos-oobe-choice-list"
        role="radiogroup"
        aria-label={t('usageType.title')}
      >
        {options.map(({ kind: value, Icon }) => (
          <label
            key={value}
            className="wcos-oobe-choice"
            data-selected={kind === value}
          >
            <input
              type="radio"
              name={group}
              checked={kind === value}
              onChange={() => setAccountDraft({ kind: value })}
            />
            <Icon aria-hidden="true" />
            <span>
              <strong>{t(`usageType.${value}.title`)}</strong>
              <small>{t(`usageType.${value}.description`)}</small>
            </span>
          </label>
        ))}
      </div>
    </AccountScreenLayout>
  )
}
