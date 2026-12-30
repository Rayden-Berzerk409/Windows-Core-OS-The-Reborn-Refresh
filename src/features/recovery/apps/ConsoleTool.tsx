import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { banner, firstState, promptOf, runCommand, type ConsoleStep } from '../core/console'
import { isExpress } from '../core/recovery.hooks'
import { schemes, useTerminalStore, type TerminalTab } from '../core/terminal.store'

/* Windows Terminal: its tabs live in the title bar and each has its session. */
export function ConsoleTool() {
  const { tabs, active, scheme, size } = useTerminalStore()
  const [background, color, cursor] = schemes[scheme]
  useEffect(() => () => useTerminalStore.getState().reset(), [])
  return <div className="rc-terminal" style={{ '--terminal': background, '--text': color, '--cursor': cursor, '--size': `${size}px` } as CSSProperties}>
    {tabs.map(tab => <Session key={tab.id} tab={tab} active={tab.id === active} />)}</div>
}

function Session({ tab, active }: { tab: TerminalTab; active: boolean }) {
  const { t } = useTranslation('recovery')
  const [lines, setLines] = useState<readonly string[]>(tab.profile === 'diskpart' ? ['Microsoft DiskPart 10.0.26337.1200\n'] : [banner])
  const [state, setState] = useState(tab.profile === 'diskpart' ? { ...firstState, mode: 'diskpart' as const } : firstState)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const history = useRef<{ list: string[]; at: number }>({ list: [], at: 0 })
  const timer = useRef(0)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [active, lines, busy])
  useEffect(() => { if (active && !busy) input.current?.focus({ preventScroll: true }) }, [active, busy])

  function play(steps: readonly ConsoleStep[]) {
    let at = 0
    const next = () => {
      const step = steps[at++]
      if (!step) { if (steps.length && !steps.some(item => item.clear)) setLines(list => [...list, '']); setBusy(false); useTerminalStore.getState().run(tab.id, null); return }
      if (step.exit) { useTerminalStore.getState().close(tab.id); return }
      if (step.clear) setLines([])
      if (step.state) setState(current => ({ ...current, ...step.state }))
      const text = step.run?.() || step.text
      if (text !== undefined) setLines(list => [...(step.over ? list.slice(0, -1) : list), text])
      timer.current = window.setTimeout(next, (step.wait ?? 0) * (isExpress() ? .4 : 1))
    }
    next()
  }

  function send() {
    setLines(list => [...list, `${promptOf(state)}${value}`])
    if (value.trim()) history.current.list.push(value)
    history.current.at = history.current.list.length
    setValue('')
    setBusy(true)
    if (value.trim()) useTerminalStore.getState().run(tab.id, value.trim())
    play(runCommand(value, state, (key, values) => String(t(key, { ...values }))))
  }

  return <div className="rc-console" role="tabpanel" hidden={!active} onClick={() => { if (!getSelection()?.toString()) input.current?.focus({ preventScroll: true }) }}>
    {lines.map((line, index) => <pre key={index}>{line}{line.endsWith('\n') && '\n'}</pre>)}
    {!busy && <form onSubmit={event => { event.preventDefault(); send() }}><label>{promptOf(state)}<input ref={input} value={value} spellCheck={false} autoComplete="off" autoCapitalize="off" aria-label={t('tools.console.title')}
      onChange={event => setValue(event.target.value)} onKeyDown={event => {
        const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
        if (!step) return
        event.preventDefault()
        const { list, at } = history.current
        history.current.at = Math.max(0, Math.min(list.length, at + step))
        setValue(list[history.current.at] ?? '')
      }} /></label></form>}
    <div ref={end} />
  </div>
}
