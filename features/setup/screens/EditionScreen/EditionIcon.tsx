import {
  Desktop24Regular,
  Board24Regular,
  Games24Regular,
  HeadsetVr24Regular,
  Tablet24Regular,
} from '@fluentui/react-icons'
import type { ShellIconId } from '../../../../core/shells'

const icons = {
  desktop: Desktop24Regular,
  board: Board24Regular,
  games: Games24Regular,
  'mixed-reality': HeadsetVr24Regular,
  tablet: Tablet24Regular,
} satisfies Record<ShellIconId, typeof Desktop24Regular>

export function EditionIcon({ icon, size = 20 }: {
  icon: ShellIconId
  size?: 20 | 32
}) {
  const Icon = icons[icon]
  return <Icon aria-hidden="true" focusable="false" style={{ width: size, height: size, flexShrink: 0 }} />
}
