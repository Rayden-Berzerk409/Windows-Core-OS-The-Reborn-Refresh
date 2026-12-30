import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { matchDemoCredential } from '../../../core/shell-session/shell-session.policy'
import { useSystemStore } from '../../../core/state/system.store'
import { useRecoveryStore } from '../core/recovery.store'

/* The tools that touch the installed system ask for its owner, also when the
   computer started from a USB drive. */
export function UnlockDialog() {
  const { t } = useTranslation(['recovery', 'desktop'])
  const account = useSystemStore(state => state.userAccount)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const { unlock, cancelUnlock } = useRecoveryStore.getState()
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)
  const [reminder, setReminder] = useState(false)
  if (!account) return null
  const kind = account.kind === 'local' ? 'password' : 'pin'
  const secret = account.kind === 'local' ? account.password : account.pin
  function send(event: FormEvent) {
    event.preventDefault()
    if (account && matchDemoCredential(account, value)) unlock()
    else { setWrong(true); setValue('') }
  }
  return <div className="rc-modal" onKeyDown={event => { if (event.key === 'Escape') cancelUnlock() }}>
    <form className="rc-dialog rc-unlock" role="dialog" aria-modal="true" aria-label={t('unlock.title')} autoComplete="off" onSubmit={send}>
      <h2>{t('unlock.title')}</h2><p>{t('unlock.body')}</p>
      <div className="rc-person"><img src={picture ?? defaultPicture} alt="" /><span><strong>{account.displayName}</strong>
        <small>{account.kind === 'local' ? t('desktop:settings.localAccount') : account.email}</small></span></div>
      {secret && <input autoFocus type="password" inputMode={kind === 'pin' ? 'numeric' : undefined} value={value} autoComplete="off"
        placeholder={t(`desktop:access.${kind}`)} aria-label={t(`desktop:access.${kind}`)} onChange={event => { setValue(event.target.value); setWrong(false) }} />}
      {wrong && <p role="alert">{t(`desktop:access.wrong.${kind}`)}</p>}
      {secret && <button type="button" className="rc-link" onClick={() => setReminder(true)}>{t(`desktop:access.forgot.${kind}`)}</button>}
      {reminder && <p role="status">{t(`desktop:access.reminder.${kind}`, { secret })}</p>}
      <footer><button type="button" onClick={cancelUnlock}>{t('cancel')}</button><button type="submit" data-primary autoFocus={!secret}>{t('continue')}</button></footer>
    </form>
  </div>
}
