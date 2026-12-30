import { useTranslation } from 'react-i18next'

import { mshellNames } from '../../../core/mshell/mshell.policy'
import { consoleCodes, stopCodes } from '../../../core/recovery'
import { useSystemStore } from '../../../core/state/system.store'
import { useRecoveryStore } from '../core/recovery.store'

export function LogsTool() {
  const { t, i18n } = useTranslation('recovery')
  const log = useRecoveryStore(state => state.log)
  const faults = useSystemStore(state => state.faults)
  const time = new Intl.DateTimeFormat(i18n.resolvedLanguage, { timeStyle: 'medium' })
  return <div className="rc-page">
    <p>{t('logs.intro')}</p>
    <table className="rc-table"><thead><tr><th>{t('logs.time')}</th><th>{t('logs.source')}</th><th>{t('logs.event')}</th></tr></thead><tbody>
      {faults.map(fault => <tr key={fault.shell ?? 'core'} data-bad><td>—</td><td>{fault.shell ? mshellNames[fault.shell] : 'Windows Core OS'}</td><td>{(fault.shell === 'scarlett' ? consoleCodes : stopCodes)[fault.level]}</td></tr>)}
      {[...log].reverse().map(line => <tr key={line.id}><td>{time.format(line.at)}</td><td>Core Recovery</td>
        <td>{t(`logs.lines.${line.key}`, line.key === 'opened' ? { tool: t(`tools.${line.values?.tool}.title`) } : { ...line.values })}</td></tr>)}
    </tbody></table>
  </div>
}
