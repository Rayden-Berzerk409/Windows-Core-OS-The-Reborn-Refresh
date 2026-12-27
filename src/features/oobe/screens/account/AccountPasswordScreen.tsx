import { useEffect, useState } from 'react'
import { Key24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { accountEmail } from '../../../../core/account'
import { useSystemStore } from '../../../../core/state/system.store'
import { useOOBEStore } from '../../core/oobe.store'
import { OOBEProgressRing } from '../../components/OOBEProgressRing'
import { AccountField } from './AccountField'
import { AccountScreenLayout } from './AccountScreenLayout'

const SIMULATED_LENGTH = 14
const KEYSTROKE_MS = 90

/* The authentic wait matches the 2023 concept (7.69 s). */
const SIGN_IN_MS = { authentic: 7690, express: 1500 } as const

/* The password types itself: this field never accepts input. */
export function AccountPasswordScreen() {
  const { t } = useTranslation('oobe')
  const mode = useSystemStore(state => state.preferences.experienceMode)
  const { kind, identity } = useOOBEStore(state => state.account)
  const { next, back } = useOOBEStore.getState()

  const [typed, setTyped] = useState(0)
  const [signingIn, setSigningIn] = useState(false)

  const email = accountEmail(kind, identity.alias)
  const ready = typed === SIMULATED_LENGTH

  useEffect(() => {
    if (ready) return
    const timer = window.setTimeout(
      () => setTyped(typed + 1),
      typed === 0 ? 700 : KEYSTROKE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [typed, ready])

  useEffect(() => {
    if (!signingIn) return
    const timer = window.setTimeout(() => {
      const signedIn = useSystemStore.getState().signInUserAccount({
        kind,
        displayName: identity.displayName,
        email,
        pin: null,
      })
      if (signedIn) next()
    }, SIGN_IN_MS[mode])
    return () => window.clearTimeout(timer)
  }, [signingIn, mode, kind, identity, email, next])

  return (
    <AccountScreenLayout
      illustration={kind === 'work' ? 'workAccount' : 'account'}
      fallback={<Key24Regular />}
      busy={signingIn}
      actions={{
        back: {
          label: t('actions.back'),
          disabled: signingIn,
          onClick: () => { back() },
        },
        primary: {
          label: t('account.signIn'),
          disabled: !ready || signingIn,
          onClick: () => setSigningIn(true),
        },
      }}
    >
      <h1>{t(`account.title.${kind}`)}</h1>
      <p>{email}</p>

      {signingIn ? (
        <div className="wcos-oobe-account-wait" role="status">
          <OOBEProgressRing size={32} label={t('account.wait')} />
          <span>{t('account.wait')}</span>
        </div>
      ) : (
        <>
          <h2 className="wcos-oobe-subheading">
            {t('account.passwordTitle')}
          </h2>
          <div className="wcos-oobe-fields">
            <AccountField
              readOnly
              type="text"
              label={t('account.password')}
              value={'•'.repeat(typed)}
              onSubmit={() => { if (ready) setSigningIn(true) }}
            />
            <p className="wcos-oobe-notice">{t('account.passwordNotice')}</p>
          </div>
        </>
      )}
    </AccountScreenLayout>
  )
}
