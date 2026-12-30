import { useTranslation } from 'react-i18next'
import {
  ArrowCounterclockwise20Regular, Power20Regular, WeatherMoon20Regular, WindowMultipleSwap20Regular,
} from '@fluentui/react-icons'

import type { LeaveAction } from '../core/desktop.types'

const options = [
  ['shutdown', Power20Regular],
  ['restart', ArrowCounterclockwise20Regular],
  ['sleep', WeatherMoon20Regular],
] as const

export function PowerOptions({ onChoose, onExperience }: {
  onChoose: (action: LeaveAction) => void
  onExperience: () => void
}) {
  const { t } = useTranslation('desktop')
  return (
    <div className="x10-power-options" role="menu">
      <button type="button" role="menuitem" onClick={onExperience}>
        <WindowMultipleSwap20Regular />{t('mshell.title')}
      </button>
      <hr />
      {options.map(([action, Icon]) => (
        <button key={action} type="button" role="menuitem" data-restart={action === 'restart' ? 'ask' : undefined} onClick={() => onChoose(action)}>
          <Icon />{t(`power.${action}.label`)}
        </button>
      ))}
    </div>
  )
}
