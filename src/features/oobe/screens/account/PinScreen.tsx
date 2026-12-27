import { useState } from 'react'
import { LockClosed24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import {
  pinMaxLength,
  validatePin,
  type PinError,
} from '../../../../core/account'
import { useSystemStore } from '../../../../core/state/system.store'
import { useOOBEStore } from '../../core/oobe.store'
import { AccountField } from './AccountField'
import { AccountScreenLayout } from './AccountScreenLayout'

export function PinIntroScreen() {
  const { t } = useTranslation('oobe')

  return (
    <AccountScreenLayout
      illustration="pin"
      fallback={<LockClosed24Regular />}
      actions={{
        primary: {
          label: t('pin.intro.action'),
          onClick: () => { useOOBEStore.getState().next() },
        },
      }}
    >
      <h1>{t('pin.intro.title')}</h1>
      <p>{t('pin.intro.description')}</p>
    </AccountScreenLayout>
  )
}

export function PinSetupScreen() {
  const { t } = useTranslation('oobe')
  const { next, back } = useOOBEStore.getState()

  const [pin, setPin] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [letters, setLetters] = useState(false)
  const [error, setError] = useState<PinError | null>(null)

  const complete = pin !== '' && confirmation !== ''

  function confirm() {
    if (!complete) return
    const result = validatePin(pin, confirmation, letters)
    setError(result)
    if (
      result === null &&
      useSystemStore.getState().setUserAccountPin(pin)
    ) {
      next()
    }
  }

  const shared = {
    type: 'password',
    inputMode: letters ? 'text' : 'numeric',
    maxLength: pinMaxLength,
    onSubmit: confirm,
  } as const

  return (
    <AccountScreenLayout
      illustration="pin"
      fallback={<LockClosed24Regular />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        secondary: { label: t('actions.cancel'), onClick: () => { back() } },
        primary: {
          label: t('pin.setup.confirm'),
          disabled: !complete,
          onClick: confirm,
        },
      }}
    >
      <h1>{t('pin.setup.title')}</h1>
      <p>{t('pin.setup.description')}</p>

      <div className="wcos-oobe-fields">
        <AccountField
          {...shared}
          autoFocus
          label={t('pin.setup.new')}
          value={pin}
          onChange={event => {
            setPin(event.target.value)
            setError(null)
          }}
        />
        <AccountField
          {...shared}
          label={t('pin.setup.repeat')}
          value={confirmation}
          error={error && t(`pin.errors.${error}`)}
          onChange={event => {
            setConfirmation(event.target.value)
            setError(null)
          }}
        />
        <label className="wcos-oobe-checkbox">
          <input
            type="checkbox"
            checked={letters}
            onChange={event => {
              setLetters(event.target.checked)
              setError(null)
            }}
          />
          {t('pin.setup.letters')}
        </label>
        <p className="wcos-oobe-notice">{t('pin.setup.notice')}</p>
      </div>
    </AccountScreenLayout>
  )
}
