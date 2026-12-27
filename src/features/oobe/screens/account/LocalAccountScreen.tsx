import { useState } from 'react'
import { Person24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { validateLocalName } from '../../../../core/account'
import { useSystemStore } from '../../../../core/state/system.store'
import { useOOBEStore } from '../../core/oobe.store'
import { AccountField } from './AccountField'
import { AccountScreenLayout } from './AccountScreenLayout'

export function LocalAccountScreen() {
  const { t } = useTranslation('oobe')
  const deviceName = useSystemStore(state => state.deviceName)
  const name = useOOBEStore(state => state.account.localName)
  const { setAccountDraft, next } = useOOBEStore.getState()

  const [missing, setMissing] = useState(false)
  const error = missing ? 'empty' : validateLocalName(name, deviceName)

  function confirm() {
    if (name.trim() === '') setMissing(true)
    else if (error === null) next()
  }

  return (
    <AccountScreenLayout
      illustration="localAccount"
      fallback={<Person24Regular />}
      actions={{
        primary: {
          label: t('actions.next'),
          onClick: confirm,
        },
      }}
    >
      <h1>{t('localAccount.title')}</h1>
      <p>{t('localAccount.description')}</p>

      <div className="wcos-oobe-fields wcos-oobe-local-fields">
        <AccountField
          autoFocus
          type="text"
          label={t('localAccount.name')}
          placeholder={t('localAccount.placeholder')}
          value={name}
          error={error && t(`localAccount.errors.${error}`)}
          onChange={event => {
            setMissing(false)
            setAccountDraft({ localName: event.target.value })
          }}
          onSubmit={confirm}
        />
      </div>
    </AccountScreenLayout>
  )
}
