import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft24Regular, ArrowRight24Regular, Backspace24Regular, DeveloperBoard20Regular, GlobeDesktop20Regular,
  Power24Regular, WindowMultipleSwap20Regular,
} from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useShellClock } from '../../shell/core/shell.hooks'
import { useDeviceAddress } from '../core/kiosk.hooks'
import { useKioskStore } from '../core/kiosk.store'

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

/* Waiting screen of the device. Nothing is reached without signing in. */
export function KioskLock() {
  const { t } = useTranslation(['kiosk', 'desktop'])
  const { clock, date } = useShellClock()
  const { ip } = useDeviceAddress()
  const name = useSystemStore(state => state.deviceName)
  const covered = useMShellUI(state => state.view !== null)
  const [power, setPower] = useState(false)
  const { showShellSignIn, powerShell } = useSystemStore.getState()

  useEffect(() => {
    if (covered) return
    const key = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLButtonElement || event.metaKey || event.ctrlKey || event.altKey) return
      if (['Tab', 'Shift', 'Meta', 'Control', 'Alt'].includes(event.key)) return
      event.preventDefault()
      showShellSignIn()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [covered, showShellSignIn])

  return (
    <div className="ki-lock">
      <button type="button" className="ki-lock-touch" aria-label={t('access.touch')} onClick={() => showShellSignIn()} />
      <section>
        <time>{clock}</time>
        <p>{date}</p>
      </section>
      <footer>
        <p><DeveloperBoard20Regular />{name}</p>
        <p><GlobeDesktop20Regular />{ip ?? t('device.offline')}</p>
        <strong>{t('access.touch')}</strong>
        <span>
          <button type="button" onClick={() => useMShellUI.getState().open('overview')}><WindowMultipleSwap20Regular />{t('desktop:mshell.title')}</button>
          <span className="ki-power">
            <button type="button" aria-label={t('desktop:access.power')} aria-expanded={power} onClick={() => setPower(!power)}><Power24Regular /></button>
            {power && <span className="ki-flyout">
              <button type="button" data-restart="ask" onClick={() => powerShell('restart')}>{t('power.restart')}</button>
              <button type="button" onClick={() => powerShell('shutdown')}>{t('power.off')}</button></span>}
          </span>
        </span>
      </footer>
    </div>
  )
}

export function KioskSignIn() {
  const { t } = useTranslation(['kiosk', 'desktop'])
  const account = useSystemStore(state => state.userAccount)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const leaving = useKioskStore(state => state.leaving)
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
  const send = (event: FormEvent) => { event.preventDefault(); submit(value) }
  const press = (key: string) => { type(value + key); field.current?.focus() }

  return (
    <form className="ki-signin" autoComplete="off" onSubmit={send}>
      <div className="ki-signin-card">
        <button type="button" className="ki-signin-back" aria-label={t('desktop:window.back')} onClick={() => lockShell()}><ArrowLeft24Regular /></button>
        <img src={picture ?? defaultPicture} alt="" draggable={false} />
        <h1>{account?.displayName}</h1>
        <p>{local ? t('access.local') : account?.email}</p>
        {leaving && <p className="ki-signin-reason">{t('access.leaving')}</p>}
        {!secret ? <button type="submit" data-primary autoFocus>{t('desktop:access.signIn')}</button> : <>
          <div className="ki-signin-field" data-error={error}>
            <input ref={field} autoFocus type="password" value={value} inputMode={local ? undefined : 'none'}
              placeholder={t(`desktop:access.${kind}`)} aria-label={t(`desktop:access.${kind}`)}
              autoComplete="off" spellCheck={false} onChange={event => type(event.target.value)} />
            <button type="submit" aria-label={t('desktop:access.signIn')}><ArrowRight24Regular /></button>
          </div>
          {error && <p role="alert">{t(`desktop:access.wrong.${kind}`)}</p>}
          {!local && <div className="ki-keypad">
            {keys.map(key => <button key={key} type="button" onClick={() => press(key)}>{key}</button>)}
            <span />
            <button type="button" onClick={() => press('0')}>0</button>
            <button type="button" aria-label={t('access.erase')} disabled={!value} onClick={() => setValue(value.slice(0, -1))}><Backspace24Regular /></button>
          </div>}
          <button type="button" className="ki-link" onClick={() => setReminder(true)}>{t(`desktop:access.forgot.${kind}`)}</button>
          {reminder && <p role="status">{t(`desktop:access.reminder.${kind}`, { secret })}</p>}
        </>}
      </div>
    </form>
  )
}
