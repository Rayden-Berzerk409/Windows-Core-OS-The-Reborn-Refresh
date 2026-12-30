import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { mshellNames } from '../../core/mshell/mshell.policy'
import { recoveryVersion, type RepairLevel } from '../../core/recovery'
import { useVirtualNetworkStore } from '../../core/network'
import { useSystemStore } from '../../core/state/system.store'
import { Card } from '../shell/apps/SettingsCard'
import { useDesktopStore } from '../shell/core/desktop.store'
import { useRecoveryStore, type ToolId } from './core/recovery.store'

const kinds = [1, 2, 3, 4] as const

/* Settings > System > Recovery, the same page in the five shells. */
export function RecoveryPage() {
  const { t } = useTranslation('recovery')
  const shell = useSystemStore(state => state.activeShell)
  const version = useRecoveryStore(state => state.version)
  const online = useVirtualNetworkStore(state => !!state.connection?.internetAvailable)
  const [check, setCheck] = useState<'idle' | 'busy' | 'done' | 'offline'>('idle')
  const [asking, setAsking] = useState<'restart' | 'reinstall' | 'fault' | null>(null)
  const [level, setLevel] = useState<Exclude<RepairLevel, 5>>(1)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const name = shell ? mshellNames[shell] : ''

  function search() {
    if (!online) { setCheck('offline'); return }
    setCheck('busy')
    timer.current = window.setTimeout(() => { useRecoveryStore.setState({ version: recoveryVersion.updated }); setCheck('done') }, 3200)
  }
  function restart(tool: ToolId | null) {
    useRecoveryStore.setState({ first: tool })
    if (shell === 'windows-10x') useDesktopStore.getState().update({ leaving: 'restart' })
    else useSystemStore.getState().powerShell('restart')
  }
  function accept() {
    const system = useSystemStore.getState()
    if (asking === 'fault') {
      if (!system.simulateFault({ shell: level < 3 ? shell : null, level })) return
      system.requestRecovery(null)
      restart(null)
    } else {
      system.requestRecovery('settings')
      restart(asking === 'reinstall' ? 'reinstall' : null)
    }
  }
  const question = (id: 'restart' | 'reinstall' | 'fault') => asking === id && <div className="rc-page-ask" role="alertdialog" aria-label={t('page.sure')}>
    <p>{t(`page.ask.${id}`)}</p>
    <button type="button" autoFocus onClick={() => setAsking(null)}>{t('cancel')}</button>
    <button type="button" data-primary onClick={accept}>{t('restartNow')}</button></div>

  return <div className="rc-settings">
    <p>{t('page.intro')}</p>
    <h3>Core Recovery WinPE</h3>
    <Card title={t('page.state')} body={t('page.stateBody', { version })} />
    <Card title={t('page.update')} body={t(`page.check.${check}`)}><button type="button" disabled={check === 'busy'} onClick={search}>{t('page.search')}</button></Card>
    <h3>{t('page.options')}</h3>
    <Card title={t('page.advanced')} body={t('page.advancedBody')}><button type="button" onClick={() => setAsking('restart')}>{t('restartNow')}</button></Card>
    {question('restart')}
    <Card title={t('page.reinstall')} body={t('page.reinstallBody')}><button type="button" onClick={() => setAsking('reinstall')}>{t('page.open')}</button></Card>
    {question('reinstall')}
    <Card title={t('page.keys')} body={t('page.keysBody')} />
    <h3>{t('page.simulation')}</h3>
    <p>{t('page.simulationBody')}</p>
    <Card title={t('page.fault')}><select value={level} aria-label={t('page.fault')} onChange={event => setLevel(Number(event.target.value) as typeof level)}>
      {kinds.map(id => <option key={id} value={id}>{t(`page.faults.${id}`, { shell: name })}</option>)}</select>
      <button type="button" onClick={() => setAsking('fault')}>{t('page.simulate')}</button></Card>
    {question('fault')}
  </div>
}
