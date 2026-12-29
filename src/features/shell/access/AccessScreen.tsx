import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Accessibility24Regular, ArrowRight20Regular, Battery1024Filled, Eye20Regular,
  GlobeProhibited24Regular, Power24Regular, Wifi124Regular, WifiOff24Regular,
} from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useDesktopStore } from '../core/desktop.store'
import { useShellClock, useShellNetwork } from '../core/shell.hooks'
import { NetworkList } from '../desktop/NetworkList'
import { PowerOptions } from '../desktop/PowerOptions'
import { Switch } from '../desktop/controls'
import { Wallpaper } from './Wallpaper'

function LockLayer({ onUnlock }: { onUnlock: () => void }) {
  const { t } = useTranslation('desktop')
  const { clock, date } = useShellClock()
  const { connection } = useShellNetwork()
  const start = useRef<number | null>(null)

  return (
    <button type="button" className="x10-lock" aria-label={t('access.unlock')}
      onPointerDown={event => { start.current = event.clientY }}
      onPointerUp={event => {
        if (start.current !== null && start.current - event.clientY > 40) onUnlock()
        start.current = null
      }}
      onClick={onUnlock}>
      <time>{clock}</time>
      <span className="x10-lock-date">{date}</span>
      <span className="x10-lock-status">
        {connection ? <Wifi124Regular /> : <WifiOff24Regular />}
        <Battery1024Filled />
      </span>
    </button>
  )
}

function SignInForm() {
  const { t } = useTranslation('desktop')
  const account = useSystemStore(state => state.userAccount)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const authenticate = useSystemStore(state => state.authenticateShell)
  const [value, setValue] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState(false)
  const [reminder, setReminder] = useState(false)
  const secret = account?.kind === 'local' ? account.password : account?.pin
  const kind = account?.kind === 'local' ? 'password' : 'pin'

  function submit(credential: string) {
    if (authenticate(credential)) return
    setError(true)
    setValue('')
    setVisible(false)
  }

  function send(event: FormEvent) {
    event.preventDefault()
    if (error) setError(false)
    else submit(value)
  }

  return (
    <form className="x10-signin" autoComplete="off" onSubmit={send}>
      <img className="x10-signin-picture" src={picture ?? defaultPicture} alt="" draggable={false} />
      <h1>{account?.displayName}</h1>
      {!secret && <button type="submit" className="x10-signin-button">{t('access.signIn')}</button>}
      {secret && error && <>
        <p role="alert">{t(`access.wrong.${kind}`)}</p>
        <button type="submit" className="x10-signin-button" autoFocus>{t('access.accept')}</button>
      </>}
      {secret && !error && <>
        <div className="x10-signin-field">
          <input autoFocus type={visible ? 'text' : 'password'} value={value}
            placeholder={t(`access.${kind}`)} aria-label={t(`access.${kind}`)}
            inputMode={kind === 'pin' ? 'numeric' : undefined}
            autoComplete="off" spellCheck={false}
            onChange={event => {
              const next = event.target.value
              setValue(next)
              // Like Windows, a correct PIN does not need Enter.
              if (kind === 'pin' && next === secret) submit(next)
            }} />
          {value && <button type="button" aria-label={t('access.reveal')}
            onPointerDown={() => setVisible(true)} onPointerUp={() => setVisible(false)}
            onPointerLeave={() => setVisible(false)}><Eye20Regular /></button>}
          <button type="submit" aria-label={t('access.signIn')}><ArrowRight20Regular /></button>
        </div>
        <button type="button" className="x10-signin-link" onClick={() => setReminder(true)}>
          {t(`access.forgot.${kind}`)}
        </button>
        {reminder && <p role="status">{t(`access.reminder.${kind}`, { secret })}</p>}
      </>}
    </form>
  )
}

type Flyout = 'network' | 'accessibility' | 'power'

function SignInTools() {
  const { t } = useTranslation('desktop')
  const { connection } = useShellNetwork()
  const motion = useSystemStore(state => state.preferences.motion)
  const transparency = useSystemStore(state => state.preferences.transparency)
  const setPreference = useSystemStore(state => state.setPreference)
  const [open, setOpen] = useState<Flyout | null>(null)
  const items = [
    ['network', connection ? Wifi124Regular : GlobeProhibited24Regular],
    ['accessibility', Accessibility24Regular],
    ['power', Power24Regular],
  ] as const

  return (
    <div className="x10-signin-tools" onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return
      event.stopPropagation()
      setOpen(null)
    }}>
      {open && <div className="x10-signin-flyout" data-kind={open}>
        {open === 'network' && <NetworkList />}
        {open === 'accessibility' && <>
          <Switch label={t('settings.motion')} checked={motion !== 'reduced'}
            onChange={checked => setPreference('motion', checked ? 'full' : 'reduced')} />
          <Switch label={t('settings.transparency')} checked={transparency}
            onChange={checked => setPreference('transparency', checked)} />
        </>}
        {open === 'power' &&
          <PowerOptions onChoose={leaving => useDesktopStore.getState().update({ leaving })}
            onExperience={() => { setOpen(null); useMShellUI.getState().open('overview') }} />}
      </div>}
      {items.map(([id, Icon]) => (
        <button key={id} type="button" title={t(`access.${id}`)} aria-label={t(`access.${id}`)}
          aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>
          <Icon />
        </button>
      ))}
    </div>
  )
}

/* Recorded from Windows 11: only the contents of the lock screen are pulled
   up; the wallpaper stays alone for a moment and then dims and blurs while
   the sign-in fades in at its place. */
export function AccessScreen({ stage, leaving = false }: {
  stage: 'lockscreen' | 'signin'
  leaving?: boolean
}) {
  const unlock = useSystemStore(state => state.showShellSignIn)
  const lock = useSystemStore(state => state.lockShell)
  const modalOpen = useMShellUI(state => state.view !== null)
  const signingIn = stage === 'signin'
  const show = useCallback(() => { unlock() }, [unlock])

  useEffect(() => {
    if (leaving || modalOpen) return
    function key(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey) return
      if (signingIn) {
        if (event.key === 'Escape') lock()
      } else if (event.key.length === 1 || event.key === 'Enter' || event.key === 'ArrowUp') {
        event.preventDefault()
        unlock()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [leaving, lock, signingIn, unlock, modalOpen])

  return (
    <div className="x10-access" data-stage={stage} inert={leaving || modalOpen}>
      <div className="x10-access-scene">
        <Wallpaper />
        <div className="x10-access-blur"><Wallpaper blurred /></div>
      </div>
      <div className="x10-lock-layer" inert={signingIn}><LockLayer onUnlock={show} /></div>
      {signingIn && <><SignInForm /><SignInTools /></>}
    </div>
  )
}
