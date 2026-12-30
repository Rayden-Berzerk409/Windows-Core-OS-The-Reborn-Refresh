import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowCounterclockwise20Regular, Board20Regular, ChevronRight20Regular, ConferenceRoom20Regular, NumberSymbol20Regular,
  People28Regular, Person24Regular, PhoneLaptop20Regular, Power20Regular, Power24Regular,
  QuestionCircle24Regular, ShareScreenPerson28Regular, Whiteboard24Regular, WindowMultipleSwap20Regular,
} from '@fluentui/react-icons'

import { setupAssets } from '../../../assets/setup.assets'
import { useSystemStore } from '../../../core/state/system.store'
import { useMShellUI } from '../../mshell/mshell.ui'
import { useAgenda, useFormat } from '../core/aruba.hooks'
import { guestBoard, useArubaStore } from '../core/aruba.store'
import type { ArubaAppId } from '../core/aruba.types'
import { useShellClock } from '../../shell/core/shell.hooks'

/* The Welcome of Windows 10 Team with the agenda of Teams Rooms. */
export function Welcome() {
  const { t } = useTranslation(['aruba', 'desktop'])
  const { clock, date } = useShellClock()
  const { now, meetings } = useAgenda()
  const format = useFormat()
  const room = useSystemStore(state => state.deviceName)
  const account = useSystemStore(state => state.userAccount)
  const active = useArubaStore(state => state.active)
  const { update } = useArubaStore.getState()
  const [open, setOpen] = useState<'power' | 'help' | null>(null)
  const [next, ...later] = meetings
  const minutes = Math.max(1, Math.round((next.from - now) / 60_000))

  function signIn(app?: ArubaAppId, value?: string) {
    update({ pending: app ? { app, value } : null })
    useSystemStore.getState().showShellSignIn()
  }
  const flyout = (id: 'power' | 'help') => setOpen(open === id ? null : id)

  return (
    <div className="aruba-welcome" onKeyDown={event => { if (event.key === 'Escape') setOpen(null) }}>
      <header>
        <strong><ConferenceRoom20Regular />{room}</strong>
        <span><NumberSymbol20Regular />{t('room.id')}</span>
      </header>

      <section aria-label={t('welcome.label')}>
        <time>{clock}</time>
        <p className="aruba-welcome-date">{date}</p>

        <article className="aruba-next">
          <span>{t('welcome.starts', { count: minutes })}</span>
          <h1>{t(`meetings.${next.id}`)}</h1>
          <p>{format.range(next.from, next.to)} · {next.host}</p>
          <button type="button" onClick={() => signIn('teams', `join:${next.id}`)}>{t('meet.join')}</button>
        </article>

        <ul className="aruba-agenda">
          {later.map(meeting => (
            <li key={meeting.id}><button type="button" onClick={() => signIn('teams')}>
              <i /><span><strong>{t(`meetings.${meeting.id}`)}</strong>{format.range(meeting.from, meeting.to)}</span>
              <ChevronRight20Regular />
            </button></li>
          ))}
        </ul>

        <div className="aruba-welcome-tiles">
          <button type="button" onClick={() => signIn('teams')}><People28Regular />{t('welcome.meet')}</button>
          <button type="button" data-primary onClick={() => update({ guest: guestBoard() })}><Whiteboard24Regular />{t('welcome.board')}</button>
          <button type="button" onClick={() => signIn('connect')}><ShareScreenPerson28Regular />{t('welcome.connect')}</button>
        </div>

        <button type="button" className="aruba-welcome-account" onClick={() => signIn()}>
          <Person24Regular />
          <span>{active ? t('welcome.resume', { name: account?.displayName }) : t('welcome.signIn')}</span>
          <ChevronRight20Regular />
        </button>
      </section>

      <footer>
        <span><PhoneLaptop20Regular />{t('welcome.companion')}</span>
        <img src={setupAssets.branding.symbolWhite} alt="Windows" />
        <div>
          {open && <div className="aruba-flyout" role={open === 'power' ? 'menu' : 'note'}>
            {open === 'help' ? <><h2>{t('help.title')}</h2>
              <p><Board20Regular />{t('help.board')}</p>
              <p><Person24Regular />{t('help.account')}</p>
              <p><ArrowCounterclockwise20Regular />{t('help.end')}</p></>
              : <>
                <button type="button" role="menuitem" onClick={() => { setOpen(null); useMShellUI.getState().open('overview') }}><WindowMultipleSwap20Regular />{t('desktop:mshell.title')}</button>
                <button type="button" role="menuitem" data-restart="ask" onClick={() => useSystemStore.getState().powerShell('restart')}><ArrowCounterclockwise20Regular />{t('desktop:power.restart.label')}</button>
                <button type="button" role="menuitem" onClick={() => useSystemStore.getState().powerShell('shutdown')}><Power20Regular />{t('desktop:power.shutdown.label')}</button>
              </>}
          </div>}
          <button type="button" aria-label={t('help.title')} aria-expanded={open === 'help'} onClick={() => flyout('help')}><QuestionCircle24Regular /></button>
          <button type="button" aria-label={t('desktop:access.power')} aria-expanded={open === 'power'} onClick={() => flyout('power')}><Power24Regular /></button>
        </div>
      </footer>
    </div>
  )
}
