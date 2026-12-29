import type { PadButton } from '../../core/gamepad/gamepad'
import { XboxLogo } from './XboxLogo'

const labels: Partial<Record<PadButton, string>> = {
  a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', ls: 'L', rs: 'R',
}

function Drawing({ button }: { button: PadButton }) {
  switch (button) {
    case 'menu': return <path d="M7 9h10M7 12h10M7 15h10" />
    case 'view': return <path d="M6.500 7h7v6h-7zM10.500 13.500V17h7v-6H14" />
    default: return <><path d="M10 6h4v4h4v4h-4v4h-4v-4H6v-4h4z" />
      <path className="pad-arrow" d={{ up: 'M12 7v3', down: 'M12 14v3', left: 'M7 12h3', right: 'M14 12h3' }[button as 'up'] ?? ''} /></>
  }
}

/* A button of the controller inside a line of text. */
export function Glyph({ button }: { button: PadButton }) {
  const label = labels[button]
  if (button === 'guide') return <kbd className="pad-glyph" data-button="guide" aria-label="Xbox"><XboxLogo /></kbd>
  return label ? <kbd className="pad-glyph" data-button={button}>{label}</kbd>
    : <kbd className="pad-glyph" data-button={button} aria-label={button}><svg viewBox="0 0 24 24" aria-hidden="true"><Drawing button={button} /></svg></kbd>
}
