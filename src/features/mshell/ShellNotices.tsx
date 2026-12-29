import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowSync16Regular, Dismiss16Regular, MoreHorizontal16Regular } from '@fluentui/react-icons'

import { mshellNames } from '../../core/mshell/mshell.policy'
import { useSystemStore } from '../../core/state/system.store'
import type { ShellId } from '../../core/types/system.types'
import { useDesktopStore } from '../shell/core/desktop.store'
import { useMShellUI } from './mshell.ui'

/* A notification nobody answers comes back as a window, as in Windows Update. */
const UNANSWERED = 25_000
const SNOOZE = 5 * 60_000

function Reminder({ shell, onSnooze }: { shell: ShellId; onSnooze: () => void }) {
  const { t } = useTranslation('desktop')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
    return () => element?.close()
  }, [])
  return (
    <dialog ref={dialog} className="mshell-reminder" aria-label={t('mshell.notice.popupTitle')}
      onCancel={event => { event.preventDefault(); onSnooze() }}>
      <div><h2>{t('mshell.notice.popupTitle')}</h2><p>{t('mshell.notice.popupBody', { shell: mshellNames[shell] })}</p></div>
      <footer>
        <button type="button" onClick={() => { onSnooze(); useMShellUI.getState().ask(shell) }}>{t('mshell.notice.now')}</button>
        <button type="button" data-primary autoFocus onClick={onSnooze}>{t('mshell.notice.snooze')}</button>
      </footer>
    </dialog>
  )
}

function ShellNotice({ shell, aside, covered, onSettings }: { shell: ShellId; aside: boolean; covered: boolean; onSettings?: () => void }) {
  const { t } = useTranslation('desktop')
  const [mode, setMode] = useState<'toast' | 'popup' | 'snoozed'>('toast')
  const [menu, setMenu] = useState(false)
  const dismiss = () => useSystemStore.getState().dismissMShellNotice(shell)

  useEffect(() => {
    if (mode === 'popup' || (covered && mode === 'toast')) return
    const timer = window.setTimeout(() => setMode(mode === 'toast' ? 'popup' : 'toast'), mode === 'toast' ? UNANSWERED : SNOOZE)
    return () => window.clearTimeout(timer)
  }, [covered, mode])

  if (covered || mode === 'snoozed') return null
  if (mode === 'popup') return <Reminder shell={shell} onSnooze={() => setMode('snoozed')} />
  return (
    <aside className="mshell-toast" data-aside={aside} role="status">
      <header>
        <ArrowSync16Regular /><span>{t('mshell.title')}</span>
        <button type="button" aria-label={t('mshell.notice.more')} aria-expanded={menu} onClick={() => setMenu(!menu)}><MoreHorizontal16Regular /></button>
        <button type="button" aria-label={t('mshell.notice.dismiss')} onClick={dismiss}><Dismiss16Regular /></button>
        {menu && <div role="menu">
          <button type="button" role="menuitem" onClick={() => { setMenu(false); useMShellUI.getState().open('overview') }}>{t('mshell.notice.overview')}</button>
          {onSettings && <button type="button" role="menuitem" onClick={() => { setMenu(false); onSettings() }}>{t('settings.pages.experiences')}</button>}
        </div>}
      </header>
      <strong>{t('mshell.notice.title', { shell: mshellNames[shell] })}</strong>
      <p>{t('mshell.notice.body')}</p>
      <footer>
        <button type="button" onClick={() => useMShellUI.getState().ask(shell)}>{t('mshell.notice.now')}</button>
        <button type="button" onClick={dismiss}>{t('mshell.notice.later')}</button>
      </footer>
    </aside>
  )
}

/* Tells that a shell is ready. `aside` leaves room for the status panel. */
export function ShellNotices({ aside = false, onSettings }: { aside?: boolean; onSettings?: () => void }) {
  const notice = useSystemStore(state => state.mshellNotices[0])
  const quiet = useDesktopStore(state => state.toggles.focus)
  const covered = useMShellUI(state => state.view !== null)
  if (!notice || quiet) return null
  return <ShellNotice key={notice} shell={notice} aside={aside} covered={covered} onSettings={onSettings} />
}
