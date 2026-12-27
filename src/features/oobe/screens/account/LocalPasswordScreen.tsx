import { useState } from 'react'
import { Person24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../../core/state/system.store'
import { useOOBEStore } from '../../core/oobe.store'
import { AccountField } from './AccountField'
import { AccountScreenLayout } from './AccountScreenLayout'

/* As in Windows, an empty password creates an account without one
   and any other password is confirmed on a second page. */
export function LocalPasswordScreen() {
  const { t } = useTranslation('oobe')
  const name = useOOBEStore(state => state.account.localName)
  const { next, back } = useOOBEStore.getState()

  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [mismatch, setMismatch] = useState(false)

  function finish(value: string | null) {
    const created = useSystemStore.getState().signInUserAccount({
      kind: 'local',
      displayName: name.trim(),
      password: value,
    })
    if (created) next()
  }

  function submit() {
    if (password === '') {
      finish(null)
    } else if (!confirming) {
      setConfirming(true)
    } else if (confirmation === password) {
      finish(password)
    } else {
      setConfirmation('')
      setMismatch(true)
    }
  }

  function goBack() {
    if (!confirming) {
      back()
      return
    }
    setConfirming(false)
    setConfirmation('')
    setMismatch(false)
  }

  const step = confirming ? 'confirm' : 'create'

  return (
    <AccountScreenLayout
      illustration="localAccount"
      fallback={<Person24Regular />}
      actions={{
        back: { label: t('actions.back'), onClick: goBack },
        primary: {
          label: t('actions.next'),
          disabled: confirming && confirmation === '',
          onClick: submit,
        },
      }}
    >
      <h1>{t(`localPassword.${step}.title`)}</h1>
      <p>{t(`localPassword.${step}.description`)}</p>

      <div className="wcos-oobe-fields wcos-oobe-local-fields">
        <AccountField
          key={step}
          autoFocus
          type="password"
          label={t(`localPassword.${step}.label`)}
          placeholder={t(`localPassword.${step}.placeholder`)}
          value={confirming ? confirmation : password}
          maxLength={127}
          error={mismatch ? t('localPassword.mismatch') : null}
          onChange={event => {
            setMismatch(false)
            if (confirming) setConfirmation(event.target.value)
            else setPassword(event.target.value)
          }}
          onSubmit={submit}
        />
        <p className="wcos-oobe-notice">
          {t('localPassword.notice')}
          {!confirming && ` ${t('localPassword.optional')}`}
        </p>
      </div>
    </AccountScreenLayout>
  )
}
