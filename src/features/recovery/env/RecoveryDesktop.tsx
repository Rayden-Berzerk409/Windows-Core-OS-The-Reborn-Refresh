import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowCounterclockwise20Regular, CheckmarkCircle20Filled, ChevronRight20Regular, DeveloperBoard20Regular, ErrorCircle20Filled,
  Info20Filled, Keyboard20Regular, Power20Regular, Power24Regular, Wifi124Regular, WifiOff24Regular, WindowMultipleSwap20Regular,
} from '@fluentui/react-icons'

import { setupAssets } from '../../../assets/setup.assets'
import type { WCOSLanguage } from '../../../core/i18n'
import { mshellNames } from '../../../core/mshell/mshell.policy'
import { blockingFault } from '../../../core/recovery'
import { useSystemEnvironment } from '../../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../../core/state/system.store'
import { useShellClock, useShellNetwork } from '../../shell/core/shell.hooks'
import { useInstalledShells } from '../core/recovery.hooks'
import { useRecoveryStore } from '../core/recovery.store'
import { NetworkPicker } from './NetworkPicker'
import { RecoveryWindow } from './RecoveryWindow'
import { ToolIcon } from './ToolIcon'
import { tools } from './tools'
import { UnlockDialog } from './UnlockDialog'

const actions = ['startup', 'shells', 'restore', 'reinstall'] as const
const utilities = ['edge', 'disks', 'devices', 'console', 'updates', 'files', 'logs'] as const
const languages: readonly (readonly [WCOSLanguage, string])[] = [['es', 'Español'], ['en', 'English'], ['pt-BR', 'Português (Brasil)']]
type Flyout = 'network' | 'language' | 'power'

function Status() {
  const { t } = useTranslation('recovery')
  const faults = useSystemStore(state => state.faults)
  const installed = useSystemStore(state => state.installedShellSession !== null)
  const { open } = useRecoveryStore.getState()
  const fault = faults.find(item => item.shell === null) ?? faults[0]
  if (!installed) return <p className="rc-status" data-kind="info"><Info20Filled />{t('status.empty')}</p>
  if (!fault) return <p className="rc-status" data-kind="good"><CheckmarkCircle20Filled />{t('status.good')}</p>
  return <button type="button" className="rc-status" data-kind="bad" onClick={() => open('shells')}><ErrorCircle20Filled />
    {t(fault.shell ? 'status.shell' : 'status.core', { shell: fault.shell ? mshellNames[fault.shell] : '' })}<b>{t('status.fix')}</b></button>
}

function PowerMenu() {
  const { t } = useTranslation('recovery')
  const shells = useInstalledShells()
  const faults = useSystemStore(state => state.faults)
  const { leaveRecovery } = useSystemStore.getState()
  return <div className="rc-flyout" role="menu">
    {!shells.length && <button type="button" role="menuitem" onClick={() => leaveRecovery('continue')}><ArrowCounterclockwise20Regular />{t('power.restart')}</button>}
    {shells.map((id, index) => <button key={id} type="button" role="menuitem" disabled={!!blockingFault(faults, id) && index > 0} onClick={() => leaveRecovery('continue', id)}>
      {index ? <WindowMultipleSwap20Regular /> : <ArrowCounterclockwise20Regular />}
      <span>{t(index ? 'power.other' : 'power.continue', { shell: mshellNames[id] })}{blockingFault(faults, id) && <small>{t('health.bad')}</small>}</span></button>)}
    <hr />
    <button type="button" role="menuitem" onClick={() => leaveRecovery('firmware')}><DeveloperBoard20Regular />{t('power.firmware')}</button>
    <button type="button" role="menuitem" onClick={() => leaveRecovery('shutdown')}><Power20Regular />{t('power.off')}</button>
  </div>
}

export function RecoveryDesktop() {
  const { t } = useTranslation(['recovery', 'desktop'])
  const { reducedMotion } = useSystemEnvironment()
  const { clock } = useShellClock()
  const network = useShellNetwork()
  const { preferences } = useSystemStore()
  const entry = useSystemStore(state => state.recoveryEntry)
  const { setDisplayLanguage } = useSystemStore.getState()
  const { windows, waiting, downloads, version } = useRecoveryStore()
  const { open, focus, change } = useRecoveryStore.getState()
  const [flyout, setFlyout] = useState<Flyout | null>(null)
  const top = Math.max(0, ...windows.filter(item => !item.minimized).map(item => item.z))
  const pick = (id: Flyout, label: string, content: ReactNode) =>
    <button type="button" title={label} aria-label={label} aria-expanded={flyout === id} onClick={() => setFlyout(flyout === id ? null : id)}>{content}</button>

  return <main className="rc-desktop" data-reduced={reducedMotion}>
    <div className="rc-glow" aria-hidden="true" />
    <header className="rc-bar" onKeyDown={event => { if (event.key === 'Escape') setFlyout(null) }}>
      <img src={setupAssets.branding.symbolWhite} alt="" />
      <h1>Windows Core OS<small>The Reborn · Core Recovery WinPE</small></h1>
      <span className="rc-bar-space" />
      {pick('network', network.name ?? t('desktop:network.disconnected'), network.connection ? <Wifi124Regular /> : <WifiOff24Regular />)}
      {pick('language', t('language'), <><Keyboard20Regular />{preferences.displayLanguage.slice(0, 2).toUpperCase()}</>)}
      <time>{clock}</time>
      {pick('power', t('power.title'), <Power24Regular />)}
      {flyout && <button type="button" className="rc-veil" tabIndex={-1} aria-label={t('close')} onClick={() => setFlyout(null)} />}
      {flyout === 'network' && <div className="rc-flyout"><h2>{t('desktop:settings.pages.network')}</h2><NetworkPicker /></div>}
      {flyout === 'language' && <div className="rc-flyout" role="menu">{languages.map(([id, name]) =>
        <button key={id} type="button" role="menuitemradio" aria-checked={preferences.displayLanguage === id} onClick={() => { setDisplayLanguage(id); setFlyout(null) }}>{name}</button>)}</div>}
      {flyout === 'power' && <PowerMenu />}
    </header>

    <div className="rc-center" inert={waiting !== null}>
      <div className="rc-heading"><div><h2>{t('center.title')}</h2><p>{t('center.body')}</p></div><Status /></div>
      <div className="rc-columns">
        <section className="rc-actions" aria-label={t('center.actions')}>
          {actions.map(id => <button key={id} type="button" onClick={() => open(id)}>
            <ToolIcon tool={id} large /><span><strong>{t(`tools.${id}.title`)}</strong><small>{t(`tools.${id}.body`)}</small></span><ChevronRight20Regular /></button>)}
        </section>
        <section className="rc-utilities" aria-label={t('center.utilities')}>
          <h3>{t('center.utilities')}</h3>
          <div>{utilities.map(id => <button key={id} type="button" onClick={() => open(id)}>
            <ToolIcon tool={id} /><strong>{t(`tools.${id}.title`)}</strong><small>{t(`tools.${id}.body`)}</small></button>)}
            <button type="button" onClick={() => useSystemStore.getState().leaveRecovery('firmware')}><ToolIcon tool="firmware" />
              <strong>{t('tools.firmware.title')}</strong><small>{t('tools.firmware.body')}</small></button></div>
        </section>
      </div>
      <p className="rc-origin">{t(`origin.${entry ?? 'partition'}`)} · {t('version', { version })}</p>
    </div>

    <div className="rc-windows" inert={waiting !== null}>
      {windows.map(item => { const Tool = tools[item.tool]
        return <RecoveryWindow key={item.tool} window={item} active={item.z === top && !item.minimized}><Tool /></RecoveryWindow> })}
    </div>

    {windows.length > 0 && <nav className="rc-dock" aria-label={t('center.windows')} inert={waiting !== null}>
      <button type="button" title={t('center.title')} aria-label={t('center.title')} onClick={() => windows.forEach(item => change(item.tool, { minimized: true }))}>
        <img src={setupAssets.branding.symbolWhite} alt="" /></button><i />
      {windows.map(item => <button key={item.tool} type="button" title={t(`tools.${item.tool}.title`)} aria-label={t(`tools.${item.tool}.title`)}
        data-active={item.z === top && !item.minimized}
        onClick={() => item.z === top && !item.minimized ? change(item.tool, { minimized: true }) : focus(item.tool)}>
        <ToolIcon tool={item.tool} />{item.tool === 'edge' && downloads.length > 0 && <em>{downloads.length}</em>}</button>)}
    </nav>}
    {waiting && <UnlockDialog />}
  </main>
}
