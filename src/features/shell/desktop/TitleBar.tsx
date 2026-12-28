import { useRef, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Dismiss16Regular, Maximize16Regular, SquareMultiple16Regular, Subtract16Regular,
} from '@fluentui/react-icons'

import { useDesktopStore } from '../core/desktop.store'
import { isDialog, type ShellWindow, type SnapTarget } from '../core/desktop.types'
import { getViewport } from '../core/viewport'

/* Every app draws its own content in the bar; moving, snapping and the
   caption buttons work the same in all of them. */
export function TitleBar({ window: win, children, onClose, compact = false }: {
  window: ShellWindow
  children: ReactNode
  onClose?: () => void
  compact?: boolean
}) {
  const { t } = useTranslation('desktop')
  const { change, close, update } = useDesktopStore.getState()
  const grab = useRef<{ x: number; y: number; fromX: number; fromY: number; moved: boolean } | null>(null)
  const dialog = isDialog(win.app)
  const maximize = () => change(win.id, { snap: win.snap === 'maximized' ? null : 'maximized' })
  const onControl = (event: PointerEvent | MouseEvent) =>
    event.target instanceof Element && !!event.target.closest('button, input, [role="tab"]')

  function snapTarget(event: PointerEvent): SnapTarget | null {
    if (dialog) return null
    if (event.clientY <= 4) return 'maximized'
    if (event.clientX <= 4) return 'left'
    if (event.clientX >= getViewport().width - 4) return 'right'
    return null
  }

  return (
    <header className="x10-titlebar"
      onDoubleClick={event => { if (!dialog && !onControl(event)) maximize() }}
      onPointerDown={event => {
        if (event.button !== 0 || onControl(event)) return
        grab.current = {
          x: event.clientX - win.x, y: event.clientY - win.y,
          fromX: event.clientX, fromY: event.clientY, moved: false,
        }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        const start = grab.current
        if (!start) return
        const { width, height, bar } = getViewport()
        if (!start.moved) {
          if (Math.hypot(event.clientX - start.fromX, event.clientY - start.fromY) < 4) return
          const box = event.currentTarget.getBoundingClientRect()
          // A snapped window returns to its size under the pointer.
          grab.current = win.snap
            ? { ...start, x: (event.clientX - box.left) / box.width * win.width, y: event.clientY - box.top, moved: true }
            : { ...start, moved: true }
        }
        const { x, y } = grab.current ?? start
        change(win.id, {
          snap: null,
          x: Math.max(120 - win.width, Math.min(width - 120, event.clientX - x)),
          y: Math.max(0, Math.min(height - bar - 40, event.clientY - y)),
        })
        const snapPreview = snapTarget(event)
        if (useDesktopStore.getState().snapPreview !== snapPreview) update({ snapPreview })
      }}
      onPointerUp={event => {
        const snap = grab.current?.moved ? snapTarget(event) : null
        grab.current = null
        if (snap) change(win.id, { snap })
        update({ snapPreview: null })
      }}
      onPointerCancel={() => { grab.current = null; update({ snapPreview: null }) }}>
      <div className="x10-titlebar-content">{children}</div>
      <div className="x10-caption">
        {!compact && !dialog && <>
          <button type="button" aria-label={t('window.minimize')} title={t('window.minimize')}
            onClick={() => change(win.id, { minimized: true })}><Subtract16Regular /></button>
          <button type="button" aria-label={t(win.snap === 'maximized' ? 'window.restore' : 'window.maximize')}
            title={t(win.snap === 'maximized' ? 'window.restore' : 'window.maximize')} onClick={maximize}>
            {win.snap === 'maximized' ? <SquareMultiple16Regular /> : <Maximize16Regular />}</button>
        </>}
        <button type="button" data-close aria-label={t('window.close')} title={t('window.close')}
          onClick={() => onClose ? onClose() : close(win.id)}><Dismiss16Regular /></button>
      </div>
    </header>
  )
}
