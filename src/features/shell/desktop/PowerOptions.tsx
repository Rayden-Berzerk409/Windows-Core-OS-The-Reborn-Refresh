import { useTranslation } from 'react-i18next'
import {
  ArrowCounterclockwise20Regular, Power20Regular, WeatherMoon20Regular,
} from '@fluentui/react-icons'

import type { LeaveAction } from '../core/desktop.types'

const options = [
  ['shutdown', Power20Regular],
  ['restart', ArrowCounterclockwise20Regular],
  ['sleep', WeatherMoon20Regular],
] as const

export function PowerOptions({ onChoose }: { onChoose: (action: LeaveAction) => void }) {
  const { t } = useTranslation('desktop')
  return (
    <div className="x10-power-options" role="menu">
      {options.map(([action, Icon]) => (
        <button key={action} type="button" role="menuitem" onClick={() => onChoose(action)}>
          <Icon />{t(`power.${action}.label`)}
        </button>
      ))}
    </div>
  )
}
