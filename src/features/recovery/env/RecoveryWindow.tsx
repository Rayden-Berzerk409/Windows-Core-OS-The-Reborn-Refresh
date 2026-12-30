import { useEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Dismiss16Regular, Maximize16Regular, SquareMultiple16Regular, Subtract16Regular } from '@fluentui/react-icons'

import { useRecoveryStore, type ToolWindow } from '../core/recovery.store'
import { TerminalTabs } from './TerminalTabs'
import { ToolIcon } from './ToolIcon'

export function RecoveryWindow({ window: win, active, children }: { window: ToolWindow; active: boolean; children: ReactNode }) {
  const { t } = useTranslation('recovery')
  const { focus, change, close } = useRecoveryStore.getState()
  const grip = useRef<{ x: number; y: number } | null>(null)
  const frame = useRef<HTMLElement>(null)
  const title = t(`tools.${win.tool}.title`)

  useEffect(() => { if (active) frame.current?.focus({ preventScroll: true }) }, [active])

  return <section ref={frame} tabIndex={-1} className="rc-window" role="dialog" aria-label={title} data-tool={win.tool} data-active={active}
    data-maximized={win.maximized} hidden={win.minimized}
    style={{ zIndex: win.z, transform: win.maximized ? undefined : `translate(${win.x}px, ${win.y}px)` }}
    onPointerDownCapture={() => { if (!active) focus(win.tool) }}>
    <header onDoubleClick={event => { if (event.target === event.currentTarget) change(win.tool, { maximized: !win.maximized }) }}
      onPointerDown={event => {
        if (win.maximized || event.button !== 0 || (event.target as Element).closest('button')) return
        grip.current = { x: event.clientX - win.x, y: event.clientY - win.y }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        if (!grip.current) return
        const reach = { x: innerWidth * .6, y: innerHeight * .6 }
        change(win.tool, {
          x: Math.max(-reach.x, Math.min(reach.x, event.clientX - grip.current.x)),
          y: Math.max(-innerHeight * .1, Math.min(reach.y, event.clientY - grip.current.y)),
        })
      }}
      onPointerUp={() => { grip.current = null }} onPointerCancel={() => { grip.current = null }}>
      {win.tool === 'console' ? <TerminalTabs /> : <><ToolIcon tool={win.tool} /><h2>{title}</h2></>}
      <button type="button" aria-label={t('window.minimize')} onClick={() => change(win.tool, { minimized: true })}><Subtract16Regular /></button>
      <button type="button" aria-label={t(win.maximized ? 'window.restore' : 'window.maximize')} onClick={() => change(win.tool, { maximized: !win.maximized })}>
        {win.maximized ? <SquareMultiple16Regular /> : <Maximize16Regular />}</button>
      <button type="button" data-close aria-label={t('close')} onClick={() => close(win.tool)}><Dismiss16Regular /></button>
    </header>
    <div className="rc-body">{children}</div>
  </section>
}
