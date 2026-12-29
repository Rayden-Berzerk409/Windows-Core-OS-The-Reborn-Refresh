import { useEffect, useState } from 'react'

import { watchPad, type PadButton } from '../../core/gamepad/gamepad'
import { XboxLogo } from './XboxLogo'

/* Position and radius of each round button. */
const round: readonly (readonly [PadButton, number, number, number, string?])[] = [
  ['guide', 200, 46, 15], ['view', 172, 84, 7.5], ['menu', 228, 84, 7.5],
  ['y', 304, 58, 12.5, 'Y'], ['x', 277, 84, 12.5, 'X'], ['b', 331, 84, 12.5, 'B'], ['a', 304, 110, 12.5, 'A'],
  ['ls', 98, 84, 23], ['rs', 252, 146, 23],
]
const cross: Partial<Record<PadButton, string>> = {
  up: 'M138 118h20v17h-20z', down: 'M138 155h20v17h-20z', left: 'M121 135h17v20h-17z', right: 'M158 135h17v20h-17z',
}

/* Line drawing of a controller: lights up what is asked for and what is pressed. */
export function ControllerArt({ wanted, quiet = false }: { wanted?: PadButton | null; quiet?: boolean }) {
  const [held, setHeld] = useState<readonly PadButton[]>([])
  useEffect(() => watchPad((button, phase) => {
    if (phase === 'down') setHeld(list => [...list.filter(item => item !== button), button])
    if (phase === 'up') setHeld(list => list.filter(item => item !== button))
  }), [])
  const state = (button: PadButton) => held.includes(button) ? 'held' : wanted === button ? 'wanted' : undefined

  return (
    <svg className="pad-art" data-quiet={quiet} viewBox="0 0 400 290" aria-hidden="true">
      <path data-state={state('lt')} d="M84 20c4-13 14-18 32-17 12 1 20 4 23 12" />
      <path data-state={state('rt')} d="M316 20c-4-13-14-18-32-17-12 1-20 4-23 12" />
      <path data-state={state('lb')} d="M66 37c10-15 36-23 80-20l10 8" />
      <path data-state={state('rb')} d="M334 37c-10-15-36-23-80-20l-10 8" />
      <path className="pad-body" d="M156 25h88c12-9 60-9 86 9 14 10 20 24 27 48 16 56 30 118 32 158 1 26-10 42-27 44-19 2-34-18-51-40-16-21-27-27-51-27H140c-24 0-35 6-51 27-17 22-32 42-51 40-17-2-28-18-27-44 2-40 16-102 32-158 7-24 13-38 27-48 26-18 74-18 86-9Z" />
      <circle className="pad-plate" cx="148" cy="145" r="33" />
      {Object.entries(cross).map(([button, d]) => <path key={button} d={d} data-state={state(button as PadButton)} />)}
      <rect x="191" y="99" width="18" height="9" rx="4.500" />
      {round.map(([button, x, y, r, label]) => <g key={button} data-state={state(button)} data-button={button}>
        <circle cx={x} cy={y} r={r} />
        {label && <text x={x} y={y + 5}>{label}</text>}
        {button === 'guide' && <XboxLogo x={x - 11} y={y - 11} width={22} height={22} />}
        {(button === 'ls' || button === 'rs') && <circle cx={x} cy={y} r={r - 7} />}
      </g>)}
    </svg>
  )
}
