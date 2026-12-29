import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft24Regular, ArrowRight24Regular, Backspace24Regular } from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useArubaStore } from '../core/aruba.store'

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

/* The account stays in the room: each session only asks for its PIN. */
export function ArubaSignIn() {
  const { t } = useTranslation(['aruba', 'desktop'])
  const account = useSystemStore(state => state.userAccount)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const pending = useArubaStore(state => state.pending)
  const covered = useMShellUI(state => state.view !== null)
  const { authenticateShell, lockShell } = useSystemStore.getState()
  const field = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [reminder, setReminder] = useState(false)
  const local = account?.kind === 'local'
  const secret = account?.kind === 'local' ? account.password : account?.pin
  const kind = local ? 'password' : 'pin'

  useEffect(() => {
    if (covered) return
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') lockShell() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [covered, lockShell])

  function submit(credential: string) {
    if (authenticateShell(credential)) return
    setError(true)
    setValue('')
  }
  function type(next: string) {
    setError(false)
    setValue(next)
    if (!local && next === secret) submit(next)
  }
  function send(event: FormEvent) {
    event.preventDefault()
    submit(value)
  }
  const press = (key: string) => { type(value + key); field.current?.focus() }

  return (
    <form className="aruba-signin" autoComplete="off" onSubmit={send}>
      <button type="button" className="aruba-signin-back" aria-label={t('desktop:window.back')} onClick={() => lockShell()}><ArrowLeft24Regular /></button>
      <img src={picture ?? defaultPicture} alt="" draggable={false} />
      <h1>{account?.displayName}</h1>
      <p>{account?.kind === 'local' ? t('signin.local') : account?.email}</p>
      {pending && <p className="aruba-signin-reason">{t('signin.reason', { app: t(`apps.${pending.app}`) })}</p>}
      {!secret ? <button type="submit" data-primary autoFocus>{t('desktop:access.signIn')}</button> : <>
        <div className="aruba-signin-field" data-error={error}>
          <input ref={field} autoFocus type="password" value={value} inputMode={local ? undefined : 'none'}
            placeholder={t(`desktop:access.${kind}`)} aria-label={t(`desktop:access.${kind}`)}
            autoComplete="off" spellCheck={false} onChange={event => type(event.target.value)} />
          <button type="submit" aria-label={t('desktop:access.signIn')}><ArrowRight24Regular /></button>
        </div>
        {error && <p role="alert">{t(`desktop:access.wrong.${kind}`)}</p>}
        {!local && <div className="aruba-keypad">
          {keys.map(key => <button key={key} type="button" onClick={() => press(key)}>{key}</button>)}
          <span />
          <button type="button" onClick={() => press('0')}>0</button>
          <button type="button" aria-label={t('signin.erase')} disabled={!value} onClick={() => setValue(value.slice(0, -1))}><Backspace24Regular /></button>
        </div>}
        <button type="button" className="aruba-link" onClick={() => setReminder(true)}>{t(`desktop:access.forgot.${kind}`)}</button>
        {reminder && <p role="status">{t(`desktop:access.reminder.${kind}`, { secret })}</p>}
      </>}
    </form>
  )
}
