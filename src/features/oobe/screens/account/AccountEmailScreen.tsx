import { useState } from 'react'
import { Mail24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import {
  accountDomain,
  accountEmail,
  aliasMaxLength,
  displayNameMaxLength,
  isValidAlias,
  isValidDisplayName,
} from '../../../../core/account'
import { useOOBEStore } from '../../core/oobe.store'
import { AccountField } from './AccountField'
import { AccountScreenLayout } from './AccountScreenLayout'

/* The address is chosen, never typed whole: visitors must not
   enter a real one on a page that resembles a real sign-in. */
export function AccountEmailScreen() {
  const { t } = useTranslation('oobe')
  const { kind, identity } = useOOBEStore(state => state.account)
  const { setAccountDraft, next, back } = useOOBEStore.getState()

  const [creating, setCreating] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [alias, setAlias] = useState('')

  const aliasInvalid = alias.length > 0 && !isValidAlias(alias)
  const canCreate = isValidDisplayName(displayName) && isValidAlias(alias)

  function create() {
    if (!canCreate) return
    setAccountDraft({
      identity: { displayName: displayName.trim(), alias },
    })
    setCreating(false)
  }

  if (creating) {
    return (
      <AccountScreenLayout
        illustration={kind === 'work' ? 'workAccount' : 'account'}
        fallback={<Mail24Regular />}
        actions={{
          back: {
            label: t('actions.back'),
            onClick: () => setCreating(false),
          },
          primary: {
            label: t('actions.next'),
            disabled: !canCreate,
            onClick: create,
          },
        }}
      >
        <h1>{t('account.create.title')}</h1>
        <p>{t('account.create.description')}</p>

        <div className="wcos-oobe-fields">
          <AccountField
            autoFocus
            type="text"
            label={t('account.create.name')}
            value={displayName}
            maxLength={displayNameMaxLength}
            onChange={event => setDisplayName(event.target.value)}
            onSubmit={create}
          />
          <AccountField
            type="text"
            label={t('account.create.alias')}
            value={alias}
            maxLength={aliasMaxLength}
            suffix={accountDomain(kind)}
            error={aliasInvalid ? t('account.create.aliasError') : null}
            onChange={event => setAlias(event.target.value)}
            onSubmit={create}
          />
        </div>
      </AccountScreenLayout>
    )
  }

  return (
    <AccountScreenLayout
      illustration={kind === 'work' ? 'workAccount' : 'account'}
      fallback={<Mail24Regular />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        primary: { label: t('actions.next'), onClick: () => { next() } },
      }}
    >
      <h1>{t(`account.title.${kind}`)}</h1>
      <h2 className="wcos-oobe-subheading">{t('account.signIn')}</h2>

      <div className="wcos-oobe-fields">
        <AccountField
          readOnly
          type="text"
          label={t('account.email')}
          value={accountEmail(kind, identity.alias)}
          onSubmit={next}
        />
        <p className="wcos-oobe-inline">
          {t('account.noAccount')}{' '}
          <button
            type="button"
            className="wcos-oobe-link"
            onClick={() => setCreating(true)}
          >
            {t('account.createOne')}
          </button>
        </p>
        <p className="wcos-oobe-notice">{t('account.notice')}</p>
      </div>
    </AccountScreenLayout>
  )
}
