import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft20Regular, LockClosed20Regular, WindowMultipleSwap20Regular } from '@fluentui/react-icons'

import { mshellNames } from '../../core/mshell/mshell.policy'
import { shellCatalog } from '../../core/shells/shell.catalog'
import { useSystemStore } from '../../core/state/system.store'
import type { ShellId } from '../../core/types/system.types'
import { useShellClock } from '../shell/core/shell.hooks'
import { useMShellUI } from './mshell.ui'
import { ShellArt } from './ShellArt'
import { ShellNotices } from './ShellNotices'

/* Provisional home of the shells that still have no interface of their own. */
export function StandbyWorkspace({ shell }: { shell: ShellId }) {
  const { t } = useTranslation(['desktop', 'shells'])
  const phase = useSystemStore(state => state.phase)
  const account = useSystemStore(state => state.userAccount)
  const canReturn = useSystemStore(state => state.shells['windows-10x'] === 'ready')
  const { clock, date } = useShellClock()
  const [credential, setCredential] = useState('')
  const [error, setError] = useState(false)
  const actions = useSystemStore.getState()
  const { ask, open } = useMShellUI.getState()
  const kind = account?.kind === 'local' ? 'password' : 'pin'
  const secret = account?.kind === 'local' ? account.password : account?.pin

  useEffect(() => {
    if (phase !== 'shell-startup' && phase !== 'shell-welcome') return
    const timer = window.setTimeout(() => {
      const state = useSystemStore.getState()
      if (state.activeShell !== shell) return
      if (phase === 'shell-startup') state.finishShellStartup()
      else state.finishShellWelcome()
    }, 650)
    return () => window.clearTimeout(timer)
  }, [phase, shell])

  function signIn(event: FormEvent) {
    event.preventDefault()
    if (!actions.authenticateShell(credential)) setError(true)
    setCredential('')
  }

  const change = <button type="button" onClick={() => open('overview')}><WindowMultipleSwap20Regular />{t('mshell.title')}</button>
  return (
    <main className="mshell-standby" data-shell={shell}>
      <div className="mshell-standby-back"><ShellArt shell={shell} backdrop /></div>
      {phase === 'desktop' && <section>
        <div className="mshell-standby-art"><ShellArt shell={shell} large /></div>
        <span className="mshell-eyebrow">{t(`shells:categories.${shellCatalog[shell].category}`)}</span>
        <h1>{mshellNames[shell]}</h1>
        <p>{t('mshell.standby.body', { shell: mshellNames[shell] })}</p>
        <div className="mshell-actions">
          {canReturn && <button type="button" data-primary onClick={() => ask('windows-10x')}><ArrowLeft20Regular />{t('mshell.standby.back')}</button>}
          {change}
          <button type="button" onClick={() => actions.lockShell()}><LockClosed20Regular />{t('mshell.standby.lock')}</button>
        </div>
      </section>}
      {phase === 'lockscreen' && <section>
        <time>{clock}</time><p>{date}</p>
        <div className="mshell-actions">
          <button type="button" data-primary onClick={() => actions.showShellSignIn()}>{t('access.unlock')}</button>{change}</div>
      </section>}
      {phase === 'signin' && <form onSubmit={signIn}>
        <h1>{account?.displayName}</h1>
        {secret && <input autoFocus type="password" value={credential} placeholder={t(`access.${kind}`)} aria-label={t(`access.${kind}`)}
          autoComplete="off" onChange={event => { setCredential(event.target.value); setError(false) }} />}
        {error && <p role="alert">{t(`access.wrong.${kind}`)}</p>}
        <div className="mshell-actions"><button type="submit" data-primary>{t('access.signIn')}</button>{change}</div>
      </form>}
      {phase === 'shutdown' && <section><button type="button" onClick={() => actions.powerShell('start')}>{t('power.on')}</button></section>}
      {phase === 'desktop' && <ShellNotices />}
    </main>
  )
}
