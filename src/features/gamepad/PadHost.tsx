import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { XboxController24Regular } from '@fluentui/react-icons'

import { emitPad, holdKey, readPad, setPadFallback, startPads, useGamepadStore, type PadButton } from '../../core/gamepad/gamepad'
import { currentFocus, focusFirst, isTextField, moveFocus, scrollFocus, setFieldValue } from './focus'
import { usePadUI } from './pad.ui'
import { PadKeyboard } from './PadKeyboard'
import { playSound } from './sounds'
import './gamepad.css'

/* The same buttons for whoever has no controller. */
const keyboard: Readonly<Record<string, PadButton>> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'b', Home: 'guide',
  PageUp: 'lb', PageDown: 'rb', x: 'x', y: 'y', m: 'menu', v: 'view',
}

function select() {
  const element = currentFocus()
  if (!element) return focusFirst()
  if (isTextField(element)) return usePadUI.getState().type(element)
  if (element instanceof HTMLSelectElement) {
    const next = element.options[(element.selectedIndex + 1) % element.options.length]
    return setFieldValue(element, next.value)
  }
  playSound('select')
  element.click()
}

/* Whoever sets the console up with a controller goes on with it in the shell. */
let lastInput: string | undefined

/* What a button does when no screen has claimed it. */
function fallback(button: PadButton) {
  const element = currentFocus()
  switch (button) {
    case 'up': case 'down': case 'left': case 'right': {
      if (element instanceof HTMLInputElement && element.type === 'range' && (button === 'left' || button === 'right')) {
        const step = Number(element.step) || 1
        const move = Math.max(step, (Number(element.max || 100) - Number(element.min || 0)) / 20)
        const value = Number(element.value) + (button === 'left' ? -move : move)
        return setFieldValue(element, String(Math.min(Number(element.max || 100), Math.max(Number(element.min || 0), value))))
      }
      if (moveFocus(button)) playSound('move')
      return
    }
    case 'a': return select()
    case 'b': {
      const target = document.activeElement ?? document.body
      const left = target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      if (left) document.querySelector<HTMLButtonElement>('.wcos-oobe-panel:not([inert]) .wcos-oobe-back-button:not(:disabled)')?.click()
      return
    }
  }
}

/* Turns controllers and arrow keys into focus, clicks and text. Mounted by the
   screens made for a console: the OOBE and the shell of Scarlett. */
export function PadHost() {
  const { t } = useTranslation('scarlett')
  const pads = useGamepadStore(state => state.pads)
  const field = usePadUI(state => state.field)
  const known = useRef<number | null>(null)
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null)

  useEffect(() => startPads(), [])

  useEffect(() => {
    setPadFallback(fallback)
    if (lastInput) document.documentElement.dataset.input = lastInput
    const pointer = () => { if (document.documentElement.dataset.input !== 'mouse') document.documentElement.dataset.input = 'mouse' }
    window.addEventListener('pointerdown', pointer)
    window.addEventListener('mousemove', pointer)
    return () => {
      setPadFallback(null)
      window.removeEventListener('pointerdown', pointer)
      window.removeEventListener('mousemove', pointer)
      lastInput = document.documentElement.dataset.input
      delete document.documentElement.dataset.input
    }
  }, [])

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (!event.isTrusted || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
      // Space keeps pressing buttons, except in a game, where none has the focus.
      if (event.key === ' ' && document.activeElement === document.body) {
        event.preventDefault()
        holdKey('a', event.type === 'keydown')
        return
      }
      const button = keyboard[event.key.length === 1 ? event.key.toLowerCase() : event.key]
      if (!button) return
      if (event.type === 'keyup') {
        holdKey(button, false)
        emitPad(button, 'up')
        return
      }
      const typing = isTextField(document.activeElement) || !!usePadUI.getState().field
      if (typing && !['up', 'down', 'b'].includes(button)) return
      const phase = event.repeat ? 'repeat' : 'down'
      // Escape goes on its way when no screen of the console claims it.
      if (button === 'b') { if (emitPad(button, phase, true)) event.preventDefault(); return }
      event.preventDefault()
      holdKey(button, true)
      emitPad(button, phase)
    }
    const lost = () => { for (const button of Object.values(keyboard)) holdKey(button, false) }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', lost)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', lost)
    }
  }, [])

  // A screen that changes never leaves the controller without a focus.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.documentElement.dataset.input !== 'pad' || currentFocus()) return
      if (!document.querySelector('[data-pad-free]')) focusFirst()
    }, 220)
    return () => window.clearInterval(timer)
  }, [])

  // The right stick scrolls, as in the browser of the console.
  useEffect(() => {
    if (!pads.length) return
    const timer = window.setInterval(() => {
      const { ry } = readPad()
      if (ry) scrollFocus(ry * 26)
    }, 16)
    return () => window.clearInterval(timer)
  }, [pads.length])

  useEffect(() => {
    const before = known.current
    known.current = pads.length
    if (before === null ? !pads.length : before === pads.length) return
    const more = pads.length > (before ?? 0)
    const name = pads.at(-1)?.name || t('pad.generic')
    const show = window.setTimeout(() => setToast({ text: more ? t('pad.connected', { name }) : t('pad.disconnected'), id: Date.now() }))
    const hide = window.setTimeout(() => setToast(null), 4200)
    return () => { window.clearTimeout(show); window.clearTimeout(hide) }
  }, [pads, t])

  return createPortal(<>
    {toast && <div key={toast.id} className="pad-toast" role="status"><XboxController24Regular /><span>{toast.text}</span></div>}
    {field && <PadKeyboard key={field.name + field.type} field={field} />}
  </>, document.body)
}
