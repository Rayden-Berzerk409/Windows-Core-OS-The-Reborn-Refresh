import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DismissCircle48Filled } from '@fluentui/react-icons'

import { useDesktopStore } from '../core/desktop.store'
import type { ShellAppId, ShellWindow } from '../core/desktop.types'
import { shellIcon } from '../core/shell.assets'
import { TitleBar } from '../desktop/TitleBar'

/* The only programs that Run knows. */
const commands: Readonly<Record<string, ShellAppId>> = { winver: 'winver' }

export function RunApp({ window: win }: { window: ShellWindow }) {
  const { t } = useTranslation('desktop')
  const { open, close } = useDesktopStore.getState()
  const [text, setText] = useState('')
  const command = text.trim()

  function run() {
    const app = commands[command.toLowerCase().replace(/\.exe$/, '')]
    if (!app) return open('run-error', command)
    close(win.id)
    open(app)
  }

  return <>
    <TitleBar window={win}><img src={shellIcon('run')} alt="" /><span>{t('apps.run')}</span></TitleBar>
    <form className="x10-run" onSubmit={event => { event.preventDefault(); if (command) run() }}
      onKeyDown={event => { if (event.key === 'Escape') close(win.id) }}>
      <div><img src={shellIcon('run')} alt="" /><p>{t('run.body')}</p></div>
      <label>{t('run.open')}<input autoFocus value={text} spellCheck={false} autoComplete="off" autoCapitalize="none"
        onChange={event => setText(event.target.value)} /></label>
      <footer>
        <button type="submit" data-primary disabled={!command}>{t('run.ok')}</button>
        <button type="button" onClick={() => close(win.id)}>{t('run.cancel')}</button>
        <button type="button" onClick={() => open('explorer')}>{t('run.browse')}</button>
      </footer>
    </form>
  </>
}

export function RunErrorApp({ window: win }: { window: ShellWindow }) {
  const { t } = useTranslation('desktop')
  const close = () => useDesktopStore.getState().close(win.id)
  return <>
    <TitleBar window={win}><span>{win.param}</span></TitleBar>
    <div className="x10-run" role="alert" onKeyDown={event => { if (event.key === 'Escape') close() }}>
      <div><DismissCircle48Filled /><p>{t('run.unknown', { command: win.param })}</p></div>
      <footer><button type="button" autoFocus data-primary onClick={close}>{t('run.ok')}</button></footer>
    </div>
  </>
}
