import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { mshellNames, type Swap } from '../../core/mshell/mshell.policy'
import { useSystemStore } from '../../core/state/system.store'
import type { ShellId } from '../../core/types/system.types'
import { OOBEProgressBar } from '../oobe/components/OOBEProgressBar'
import { Wallpaper } from '../shell/access/Wallpaper'
import { useMShellUI } from './mshell.ui'
import { ShellArt } from './ShellArt'

function Backdrop({ shell, arriving = false }: { shell: ShellId; arriving?: boolean }) {
  return <div className="mshell-switch-back" data-shell={shell} data-arriving={arriving}>
    {shell === 'windows-10x' ? <Wallpaper blurred /> : <ShellArt shell={shell} />}
  </div>
}

/* One single screen: it asks over the blurred background and, once accepted,
   the question gives way to "Changing your experience". */
export function ShellSwitch({ from, target, swap, locked, leaving }: {
  from: ShellId
  target: ShellId
  swap: Swap | null
  locked: boolean
  leaving: boolean
}) {
  const { t } = useTranslation('desktop')
  const { back } = useMShellUI.getState()
  const names = { from: mshellNames[from], shell: mshellNames[target] }

  return (
    <section className="mshell-switch" data-style={swap?.style ?? 'standard'} data-leaving={leaving}
      role={swap ? 'status' : 'alertdialog'} aria-label={t(swap ? 'mshell.changing' : 'mshell.ask.title', names)}
      style={{ '--duration': `${swap?.duration ?? 0}ms` } as CSSProperties}>
      <Backdrop shell={from} />
      {swap && <Backdrop shell={target} arriving />}
      <div className="mshell-switch-shade" />
      {swap ? <div key="changing" className="mshell-switch-copy" data-changing>
        <h1>{t('mshell.changing')}</h1>
        <OOBEProgressBar label={t('mshell.changing')} thickness={4} duration={1.8} />
      </div> : <div key="ask" className="mshell-switch-copy">
        <h1>{t('mshell.ask.title', names)}</h1>
        <p>{t(locked ? 'mshell.ask.locked' : 'mshell.ask.body', names)}</p>
        <footer>
          <button type="button" data-primary autoFocus onClick={() => useSystemStore.getState().requestMShellSwap(target)}>{t('mshell.ask.accept')}</button>
          <button type="button" onClick={back}>{t('mshell.ask.cancel')}</button>
        </footer>
      </div>}
    </section>
  )
}
