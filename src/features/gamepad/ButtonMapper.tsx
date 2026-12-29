import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { teachPad, useGamepadStore, type PadButton, type PadInfo, type PadMap } from '../../core/gamepad/gamepad'
import { ControllerArt } from './ControllerArt'
import { Glyph } from './Glyph'
import { usePadButtons } from './pad.ui'

const order: readonly PadButton[] = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'guide', 'up', 'down', 'left', 'right']

/* Asks for the buttons one by one and remembers where each of them is. */
export function ButtonMapper({ pad, onDone }: { pad: PadInfo; onDone: () => void }) {
  const { t } = useTranslation('scarlett')
  const [step, setStep] = useState(0)
  const [map, setMap] = useState<PadMap>({})
  const wanted = order[step] as PadButton | undefined

  // What is pressed here only teaches: B must not leave the page.
  usePadButtons(() => true)

  useEffect(() => {
    if (!wanted) {
      useGamepadStore.getState().setMap(pad.id, map)
      onDone()
      return
    }
    teachPad((button, binding) => {
      useGamepadStore.getState().learn(null)
      setMap(current => ({ ...current, [button]: binding }))
      setStep(current => current + 1)
    })
    // The previous button needs a moment to be released.
    const timer = window.setTimeout(() => useGamepadStore.getState().learn(wanted), 260)
    return () => {
      window.clearTimeout(timer)
      teachPad(null)
      useGamepadStore.getState().learn(null)
    }
  }, [wanted, map, onDone, pad.id])

  return (
    <div className="pad-mapper">
      <ControllerArt wanted={wanted} quiet />
      <p role="status">{wanted && <>{t('mapper.press')} <Glyph button={wanted} /> <strong>{t(`buttons.${wanted}`)}</strong></>}</p>
      <progress max={order.length} value={step} />
      <div>
        <button type="button" onClick={() => setStep(step + 1)}>{t('mapper.skip')}</button>
        <button type="button" onClick={onDone}>{t('mapper.cancel')}</button>
      </div>
      <small>{t('mapper.note')}</small>
    </div>
  )
}
