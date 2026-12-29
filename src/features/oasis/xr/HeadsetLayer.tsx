import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Backspace24Regular, HeadsetVr24Regular, KeyboardShift24Regular } from '@fluentui/react-icons'

import { useOasisStore } from '../core/oasis.store'
import { WindowsLogo } from '../home/WindowsLogo'
import { useFollow } from '../world/anchors'
import { stage } from '../world/stage'
import { toggleStart, useHeadset, writeField } from './hand'

const rows = ['1234567890', 'qwertyuiop', 'asdfghjklñ', 'zxcvbnm@._-']

/* The keyboard that floats under what is being written. */
function FloatingKeyboard({ field }: { field: HTMLInputElement | HTMLTextAreaElement }) {
  const { t } = useTranslation(['oasis', 'scarlett'])
  const element = useFollow<HTMLDivElement>('keyboard', { distance: 1.05, lower: -.46, slack: .5, size: .7 })
  const [value, setValue] = useState(field.value)
  const [upper, setUpper] = useState(false)
  useEffect(() => {
    const timer = window.setInterval(() => { if (!field.isConnected) useHeadset.setState({ typing: null }) }, 300)
    return () => window.clearInterval(timer)
  }, [field])
  const write = (next: string) => {
    if (field.maxLength >= 0 && next.length > field.maxLength) return
    setValue(next)
    writeField(field, next)
  }
  const cased = (key: string) => upper ? key.toLocaleUpperCase() : key
  const done = () => { useHeadset.setState({ typing: null }); field.form?.requestSubmit() }
  return <div ref={element} className="oa-panel oa-keyboard" role="dialog" aria-label={t('scarlett:keyboard.title')}>
    <p>{field.type === 'password' ? '•'.repeat(value.length) : value || '\u00a0'}</p>
    {rows.map((row, i) => <div key={row}>
      {i === 3 && <button type="button" aria-label="Shift" aria-pressed={upper} onClick={() => setUpper(!upper)}><KeyboardShift24Regular /></button>}
      {[...row].map(key => <button key={key} type="button" onClick={() => write(value + cased(key))}>{cased(key)}</button>)}
      {i === 3 && <button type="button" aria-label={t('access.erase')} onClick={() => write(value.slice(0, -1))}><Backspace24Regular /></button>}</div>)}
    <div><button type="button" data-space onClick={() => write(`${value} `)}>{t('headset.space')}</button><button type="button" data-primary onClick={done}>{t('headset.done')}</button></div>
  </div>
}

/* Hands without buttons open Start from here. */
function Wrist() {
  const { t } = useTranslation('oasis')
  const element = useFollow<HTMLDivElement>('wrist', { distance: 1.05, lower: -.62, slack: .3 })
  return <div ref={element} className="oa-panel oa-wrist"><button type="button" aria-label={t('start.title')} onClick={toggleStart}><WindowsLogo /></button></div>
}

/* What only exists inside the headset. */
export function HeadsetPanels({ unlocked }: { unlocked: boolean }) {
  const inside = useOasisStore(state => state.headset === 'inside')
  const typing = useHeadset(state => state.typing)
  if (!inside) return null
  return <>{unlocked && !typing && <Wrist />}{typing && <FloatingKeyboard key={typing.name + typing.className} field={typing} />}</>
}

/* What the screen of the computer says meanwhile. */
export function HeadsetCover() {
  const { t } = useTranslation('oasis')
  const inside = useOasisStore(state => state.headset === 'inside')
  const practice = useHeadset(state => state.practice)
  if (!inside) return null
  return <div className="oa-cover-screen" data-mode={practice ? 'practice' : 'headset'} onMouseDown={event => event.preventDefault()}>
    {!practice && <><HeadsetVr24Regular /><h1>{t('headset.inside')}</h1><p>{t('headset.insideBody')}</p></>}
    {practice && <p>{t('headset.practiceBody')}</p>}
    <button type="button" data-practice onClick={() => stage.leave()}>{t('headset.leave')}</button>
  </div>
}
