import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowClockwise48Regular, WrenchScrewdriver32Regular } from '@fluentui/react-icons'

import { consoleCodes, type SystemFault } from '../../../core/recovery'
import { useSystemStore } from '../../../core/state/system.store'
import { Glyph } from '../../gamepad/Glyph'
import { PadHost } from '../../gamepad/PadHost'
import { XboxLogo } from '../../gamepad/XboxLogo'
import '../scarlett.css'

/* On a console the pointer and the controller share one selection. */
const follow = (event: MouseEvent<HTMLButtonElement>) => event.currentTarget.focus({ preventScroll: true })

/* Enter chooses here; the firmware of some makers listens to it as well. */
function keep(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === 'Escape') event.stopPropagation()
}

function Choice({ icon, title, note, selected, onSelect, onClick }: {
  icon: ReactNode; title: string; note: string; selected: boolean; onSelect: () => void; onClick: () => void
}) {
  return <button type="button" data-selected={selected} onFocus={onSelect} onClick={onClick} onMouseEnter={follow}>
    <span aria-hidden="true">{icon}</span>
    <strong>{title}</strong>
    <small>{note}</small>
  </button>
}

/* What an Xbox shows when it cannot start. It has no blue screen: it stops and
   waits for whoever holds the controller. */
export function ScarlettFailure({ fault }: { fault: SystemFault }) {
  const { t } = useTranslation('scarlett')
  // One is always marked, even while the window of the browser has no focus.
  const [selected, setSelected] = useState(0)
  const choices = useRef<HTMLDivElement>(null)

  useEffect(() => { choices.current?.querySelector('button')?.focus({ preventScroll: true }) }, [])

  return <main className="scarlett sc-failure" onKeyDown={keep}>
    <PadHost />
    <header role="alert">
      <h1>{t('failure.title')}</h1>
      <p>{t('failure.body')}</p>
    </header>
    <div ref={choices} className="sc-failure-choices">
      <Choice icon={<ArrowClockwise48Regular />} title={t('failure.restart')} note={t('failure.restartNote')}
        selected={selected === 0} onSelect={() => setSelected(0)}
        onClick={() => useSystemStore.getState().failStart()} />
      <Choice icon={<WrenchScrewdriver32Regular />} title={t('failure.troubleshoot')} note={t('failure.troubleshootNote')}
        selected={selected === 1} onSelect={() => setSelected(1)}
        onClick={() => useSystemStore.getState().enterRecovery('failures')} />
    </div>
    <footer>
      <p><strong>{t('failure.code')} <b>{consoleCodes[fault.level].slice(0, 4)}</b>{consoleCodes[fault.level].slice(4)}</strong>
        <small>{t('failure.more')} support.xbox.com</small></p>
      <span className="pad-hint"><Glyph button="a" />{t('hint.select')}</span>
    </footer>
    <XboxLogo />
  </main>
}
