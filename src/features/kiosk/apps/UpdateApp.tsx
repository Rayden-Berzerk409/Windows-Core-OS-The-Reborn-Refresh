import { useTranslation } from 'react-i18next'
import { ArrowSyncCircle48Regular, CheckmarkCircle48Filled } from '@fluentui/react-icons'

import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'
import { OOBEProgressRing } from '../../oobe/components/OOBEProgressRing'
import { Card } from '../../shell/apps/SettingsCard'
import { Switch } from '../../shell/desktop/controls'
import { useKioskDates } from '../core/kiosk.hooks'
import { useKioskStore } from '../core/kiosk.store'
import { useUpdateName } from './update.names'

/* Windows Update. Each shell has its own package and all may go together. */
export function UpdateApp() {
  const { t } = useTranslation('kiosk')
  const { update, batch, build } = useKioskStore()
  const { checkUpdates, installUpdates, set } = useKioskStore.getState()
  const online = useVirtualNetworkStore(state => state.connection !== null)
  const { moment } = useKioskDates()
  const name = useUpdateName()
  const { stage, progress, items, history, checkedAt } = update
  const percent = Math.floor(progress * 100)
  const total = items.reduce((sum, item) => sum + item.megabytes, 0)
  const working = stage === 'searching' || stage === 'downloading' || stage === 'installing'
  const paused = !online && (stage === 'searching' || stage === 'downloading')

  return <div className="ki-update">
    <header>
      {stage === 'idle' ? <CheckmarkCircle48Filled data-good /> : working && !paused ? <OOBEProgressRing size={48} label={t(`update.${stage}`)} /> : <ArrowSyncCircle48Regular />}
      <div><h1>{paused ? t('update.offline') : t(`update.${stage}`)}</h1>
        <p>{stage === 'idle' ? (checkedAt ? t('update.last', { value: moment(checkedAt) }) : t('update.never'))
          : stage === 'restart' ? t('update.restartBody') : stage === 'searching' ? '' : t('update.total', { count: items.length, size: total })}</p></div>
      {stage === 'idle' && <button type="button" className="ki-button" data-primary disabled={!online} onClick={checkUpdates}>{t('update.check')}</button>}
      {stage === 'available' && <button type="button" className="ki-button" data-primary disabled={!online} onClick={installUpdates}>{t('update.install')}</button>}
      {stage === 'restart' && <button type="button" className="ki-button" data-primary data-restart="ask" onClick={() => useSystemStore.getState().powerShell('restart')}>{t('update.now')}</button>}
    </header>
    {items.length > 0 && <ul>{items.map((item, index) => {
      const value = stage === 'restart' ? 1 : stage === 'downloading' || stage === 'installing' ? Math.max(0, Math.min(1, progress * items.length - index)) : 0
      return <li key={item.id}><span>{name(item.id)}<small>{item.megabytes} MB{stage === 'available' ? '' : ` · ${stage === 'restart' ? t('update.pending')
        : t(stage === 'installing' ? 'update.installingItem' : 'update.downloadingItem', { percent: Math.floor(value * 100) })}`}</small></span>
        <i role="progressbar" aria-label={name(item.id)} aria-valuenow={Math.floor(value * 100)} style={{ '--value': value } as React.CSSProperties} /></li>
    })}</ul>}
    {working && stage !== 'searching' && <p role="status">{percent} %</p>}
    <Card title={t('update.batch')} body={t('update.batchBody')}><Switch label={t('update.batch')} checked={batch} disabled={stage !== 'idle' && stage !== 'available'} onChange={on => { set({ batch: on }); if (stage === 'available') checkUpdates() }} /></Card>
    <h2>{t('update.history')}</h2>
    {history.length ? <ul className="ki-history">{history.map(item => <li key={`${item.id}${item.at}`}><span>{name(item.id)}</span><small>{moment(item.at)}</small></li>)}</ul> : <p>{t('update.noHistory')}</p>}
    <p className="ki-small">{t('update.build', { build })}</p>
  </div>
}
