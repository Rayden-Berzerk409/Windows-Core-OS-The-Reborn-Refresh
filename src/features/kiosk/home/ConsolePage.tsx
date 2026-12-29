import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { runLine } from '../core/device'
import { useKioskStore } from '../core/kiosk.store'

const PROMPT = 'C:\\Windows\\System32>'

/* Command line of the device. */
export function ConsolePage() {
  const { t } = useTranslation('kiosk')
  const build = useKioskStore(state => state.build)
  const [lines, setLines] = useState<readonly string[]>([`Windows Core OS - The Reborn [Version ${build}]`, 'Type help to see the commands.', ''])
  const [draft, setDraft] = useState('')
  const [past, setPast] = useState<readonly string[]>([])
  const [position, setPosition] = useState(-1)
  const end = useRef<HTMLFormElement>(null)
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [lines])

  function run() {
    const line = draft.trim()
    setLines(line.toLowerCase() === 'cls' ? [] : [...lines, `${PROMPT}${draft}`, ...runLine(draft), ''].slice(-400))
    if (line) setPast([line, ...past.filter(item => item !== line)].slice(0, 30))
    setPosition(-1)
    setDraft('')
  }
  function recall(event: KeyboardEvent) {
    const step = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = Math.max(-1, Math.min(past.length - 1, position + step))
    setPosition(next)
    setDraft(next < 0 ? '' : past[next])
  }

  return <>
    <h1>{t('pages.console')}</h1>
    <div className="ki-console" onClick={() => { if (!window.getSelection()?.toString()) field.current?.focus() }}>
      <pre aria-live="polite">{lines.join('\n')}</pre>
      <form ref={end} onSubmit={event => { event.preventDefault(); run() }}>
        <label htmlFor="ki-line">{PROMPT}</label>
        <input id="ki-line" ref={field} autoFocus value={draft} aria-label={t('pages.console')} autoComplete="off" autoCapitalize="none" spellCheck={false}
          onKeyDown={recall} onChange={event => setDraft(event.target.value)} />
      </form>
    </div>
  </>
}
