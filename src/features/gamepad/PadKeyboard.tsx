import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Backspace24Regular, KeyboardShift24Regular } from '@fluentui/react-icons'

import { focusElement, focusFirst, setFieldValue } from './focus'
import { Glyph } from './Glyph'
import { usePadButtons, usePadUI } from './pad.ui'

const letters = ['1234567890', 'qwertyuiop', 'asdfghjkl@', 'zxcvbnm.-_']
const symbols = ['1234567890', '!#$%&/()=?', '¿¡+*{}[]:;', '\'",<>~^|ñ']
const digits = ['123', '456', '789']

/* On-screen keyboard: opens when A is pressed on a field. */
export function PadKeyboard({ field }: { field: HTMLInputElement }) {
  const { t } = useTranslation('scarlett')
  const { type } = usePadUI.getState()
  const [value, setValue] = useState(field.value)
  const [upper, setUpper] = useState(false)
  const [more, setMore] = useState(false)
  const numeric = field.inputMode === 'numeric'

  useEffect(() => {
    focusFirst()
    // The screen behind may change while someone types.
    const timer = window.setInterval(() => { if (!field.isConnected) usePadUI.getState().type(null) }, 300)
    return () => window.clearInterval(timer)
  }, [field])

  function write(next: string) {
    if (field.maxLength >= 0 && next.length > field.maxLength) return
    setValue(next)
    setFieldValue(field, next)
  }
  function close() {
    type(null)
    if (field.isConnected) requestAnimationFrame(() => focusElement(field))
  }
  function done() {
    close()
    if (field.form) field.form.requestSubmit()
  }
  const erase = () => write(value.slice(0, -1))

  usePadButtons((button, phase) => {
    if (phase === 'up') return true
    if (button === 'x') erase()
    else if (button === 'y' && !numeric) write(`${value} `)
    else if (button === 'menu') done()
    else if (button === 'b') close()
    else if (button === 'lt' && !numeric) setUpper(!upper)
    else if (button === 'rt' && !numeric) setMore(!more)
    else return button === 'guide' || button === 'view'
    return true
  })

  const rows = numeric ? digits : more ? symbols : letters
  const cased = (key: string) => upper ? key.toLocaleUpperCase() : key

  return (
    <div className="pad-keyboard" data-pad-scope data-numeric={numeric} role="dialog" aria-label={t('keyboard.title')}>
      <output>{field.type === 'password' ? '•'.repeat(value.length) : value || <span>{field.placeholder || field.getAttribute('aria-label')}</span>}<i /></output>
      <div>
        {rows.map((row, line) => <div key={row}>{[...row].map((key, index) =>
          <button key={key} type="button" data-autofocus={(numeric ? line === 1 && index === 1 : line === 1 && index === 4) || undefined}
            onClick={() => write(value + cased(key))}>{cased(key)}</button>)}</div>)}
        <div>
          {numeric ? <><span /><button type="button" onClick={() => write(`${value}0`)}>0</button>
            <button type="button" aria-label={t('keyboard.erase')} onClick={erase}><Backspace24Regular /></button></> : <>
            <button type="button" aria-pressed={upper} aria-label={t('keyboard.shift')} onClick={() => setUpper(!upper)}><KeyboardShift24Regular /></button>
            <button type="button" aria-pressed={more} onClick={() => setMore(!more)}>{more ? 'abc' : '#+='}</button>
            <button type="button" data-space onClick={() => write(`${value} `)}>{t('keyboard.space')}</button>
            <button type="button" onClick={() => write(`${value}.com`)}>.com</button>
            <button type="button" aria-label={t('keyboard.erase')} onClick={erase}><Backspace24Regular /></button></>}
        </div>
      </div>
      <footer>
        <button type="button" tabIndex={-1} onClick={done}><Glyph button="menu" />{t('keyboard.done')}</button>
        <button type="button" tabIndex={-1} onClick={erase}><Glyph button="x" />{t('keyboard.erase')}</button>
        {!numeric && <span><Glyph button="y" />{t('keyboard.space')}</span>}
        <button type="button" tabIndex={-1} onClick={close}><Glyph button="b" />{t('keyboard.close')}</button>
      </footer>
    </div>
  )
}
