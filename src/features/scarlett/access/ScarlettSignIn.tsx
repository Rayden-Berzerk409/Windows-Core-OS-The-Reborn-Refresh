import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Add48Regular, ArrowRight24Regular, PersonProhibited24Regular, WindowMultipleSwap20Regular } from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { focusFirst } from '../../gamepad/focus'
import { Glyph } from '../../gamepad/Glyph'
import { usePadButtons } from '../../gamepad/pad.ui'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useShellClock } from '../../shell/core/shell.hooks'

/* "Who's playing today?": choosing a profile only opens its sign-in. */
export function ScarlettSignIn({ stage, covered }: { stage: 'lockscreen' | 'signin'; covered: boolean }) {
  const { t } = useTranslation(['scarlett', 'desktop'])
  const account = useSystemStore(state => state.userAccount)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const { authenticateShell, lockShell, showShellSignIn } = useSystemStore.getState()
  const { time } = useShellClock()
  const screen = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [reminder, setReminder] = useState(false)
  const [note, setNote] = useState<'add' | 'skip' | null>(null)
  const local = account?.kind === 'local'
  const secret = account?.kind === 'local' ? account.password : account?.pin
  const kind = local ? 'password' : 'pin'
  const asking = stage === 'signin'

  useEffect(() => { if (screen.current) focusFirst(screen.current) }, [stage])

  usePadButtons((button, phase) => {
    if (button === 'guide' || button === 'view') return true
    if (button !== 'b') return
    if (phase === 'down' && asking) lockShell()
    return asking
  }, !covered)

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

  return (
    <div className="sc-access" data-stage={stage} ref={screen} inert={covered}>
      <time>{time}</time>
      <h1>{asking ? t('access.signIn', { name: account?.displayName }) : t('access.who')}</h1>
      <div className="sc-profiles">
        <button type="button" data-autofocus={!asking || undefined} disabled={asking} data-profile onClick={() => showShellSignIn()}>
          <img src={picture ?? defaultPicture} alt="" draggable={false} />
          <strong>{account?.displayName}</strong><small>{account?.kind === 'local' ? t('access.local') : account?.email}</small>
        </button>
        {!asking && <>
          <button type="button" onClick={() => setNote('add')}><span><Add48Regular /></span><strong>{t('access.add')}</strong></button>
          <button type="button" onClick={() => setNote('skip')}><span><PersonProhibited24Regular /></span><strong>{t('access.skip')}</strong></button>
        </>}
      </div>
      {asking && <form autoComplete="off" onSubmit={send}>
        {secret ? <>
          <div className="sc-secret" data-error={error}>
            <input data-autofocus type="password" value={value} inputMode={!local && /^\d+$/.test(secret) ? 'numeric' : undefined}
              placeholder={t(`desktop:access.${kind}`)} aria-label={t(`desktop:access.${kind}`)} autoComplete="off" spellCheck={false}
              onChange={event => type(event.target.value)} />
            <button type="submit" aria-label={t('desktop:access.signIn')}><ArrowRight24Regular /></button>
          </div>
          {error && <p role="alert">{t(`desktop:access.wrong.${kind}`)}</p>}
          <button type="button" className="sc-link" onClick={() => setReminder(true)}>{t(`desktop:access.forgot.${kind}`)}</button>
          {reminder && <p role="status">{t(`desktop:access.reminder.${kind}`, { secret })}</p>}
        </> : <button type="submit" className="sc-button" data-primary data-autofocus>{t('desktop:access.signIn')}</button>}
      </form>}
      {note && !asking && <p className="sc-access-note" role="status">{t(`access.${note}Note`)}</p>}
      <footer>
        <span className="pad-hint"><Glyph button="a" />{t('hint.select')}</span>
        {asking && <span className="pad-hint"><Glyph button="b" />{t('hint.back')}</span>}
        <button type="button" onClick={() => useMShellUI.getState().open('overview')}><WindowMultipleSwap20Regular />{t('desktop:mshell.title')}</button>
      </footer>
    </div>
  )
}
