import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft24Regular, ArrowRight24Regular, Backspace24Regular, Eye24Regular, Power20Regular, WindowMultipleSwap20Regular } from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useShellClock } from '../../shell/core/shell.hooks'
import { play } from '../core/sounds'
import { WindowsLogo } from '../home/WindowsLogo'
import { useFollow } from '../world/anchors'
import { stage } from '../world/stage'

const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

/* The clock floats in the place, which waits in the dark. */
export function OasisLock() {
  const { t } = useTranslation(['oasis', 'desktop'])
  const element = useFollow<HTMLElement>('lock', { slack: .3 })
  const { clock, date } = useShellClock()
  const covered = useMShellUI(state => state.view !== null)
  const [power, setPower] = useState(false)
  const { showShellSignIn, powerShell } = useSystemStore.getState()

  useEffect(() => {
    if (covered) return
    const key = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLButtonElement || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key !== 'Enter' && event.key !== ' ' && !/^[\p{L}\p{N}]$/u.test(event.key)) return
      event.preventDefault()
      showShellSignIn()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [covered, showShellSignIn])

  return <section ref={element} className="oa-panel oa-lock">
    <button type="button" className="oa-lock-main" onClick={() => showShellSignIn()}>
      <time>{clock}</time><span>{date}</span><i><Eye24Regular /></i><strong>{t('access.touch')}</strong></button>
    <footer>
      <button type="button" onClick={() => { stage.leave(); useMShellUI.getState().open('overview') }}><WindowMultipleSwap20Regular />{t('desktop:mshell.title')}</button>
      <button type="button" aria-expanded={power} onClick={() => setPower(!power)}><Power20Regular />{t('desktop:access.power')}</button>
      {power && <><button type="button" data-restart="ask" onClick={() => powerShell('restart')}>{t('desktop:power.restart.label')}</button><button type="button" onClick={() => powerShell('shutdown')}>{t('desktop:power.shutdown.label')}</button></>}
    </footer>
  </section>
}

/* The eyes only tell who is there; entering always asks for the PIN. */
export function OasisSignIn() {
  const { t } = useTranslation(['oasis', 'desktop'])
  const element = useFollow<HTMLFormElement>('signin', { distance: 1.5, slack: .3 })
  const account = useSystemStore(state => state.userAccount)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const covered = useMShellUI(state => state.view !== null)
  const { authenticateShell, lockShell } = useSystemStore.getState()
  const field = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [reminder, setReminder] = useState(false)
  const local = account?.kind === 'local'
  const secret = account?.kind === 'local' ? account.password : account?.pin
  const kind = local ? 'password' : 'pin'

  useEffect(() => { field.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    if (covered) return
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') lockShell() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [covered, lockShell])

  function submit(credential: string) {
    if (authenticateShell(credential)) { play('open'); return }
    play('wrong')
    setError(true)
    setValue('')
  }
  function type(next: string) {
    setError(false)
    setValue(next)
    if (!local && next === secret) submit(next)
  }
  const send = (event: FormEvent) => { event.preventDefault(); submit(value) }

  return <form ref={element} className="oa-panel oa-signin" autoComplete="off" onSubmit={send}>
    <button type="button" className="oa-signin-back" aria-label={t('desktop:window.back')} onClick={() => lockShell()}><ArrowLeft24Regular /></button>
    <span className="oa-iris"><img src={picture ?? defaultPicture} alt="" draggable={false} /></span>
    <h1>{account?.displayName}</h1><p>{t('access.recognized')}</p>
    {!secret ? <button type="submit" data-primary>{t('desktop:access.signIn')}</button> : <>
      <div className="oa-field" data-error={error}>
        <input ref={field} name="credential" type="password" value={value} inputMode={local ? undefined : 'none'} placeholder={t(`desktop:access.${kind}`)} aria-label={t(`desktop:access.${kind}`)}
          autoComplete="off" spellCheck={false} onChange={event => type(event.target.value)} />
        <button type="submit" aria-label={t('desktop:access.signIn')}><ArrowRight24Regular /></button></div>
      {error && <p role="alert">{t(`desktop:access.wrong.${kind}`)}</p>}
      {!local && <div className="oa-keypad">{digits.map(key => <button key={key} type="button" onClick={() => type(value + key)}>{key}</button>)}
        <span /><button type="button" onClick={() => type(`${value}0`)}>0</button>
        <button type="button" aria-label={t('access.erase')} disabled={!value} onClick={() => setValue(value.slice(0, -1))}><Backspace24Regular /></button></div>}
      <button type="button" className="oa-link" onClick={() => setReminder(true)}>{t(`desktop:access.forgot.${kind}`)}</button>
      {reminder && <p role="status">{t(`desktop:access.reminder.${kind}`, { secret })}</p>}</>}
  </form>
}

export function OasisMessage({ title, body }: { title: string; body?: string }) {
  const element = useFollow<HTMLElement>('message', { slack: .1 })
  return <section ref={element} className="oa-message" role="status"><WindowsLogo /><h1>{title}</h1>{body && <p>{body}</p>}</section>
}
