import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckmarkCircle32Filled, DismissCircle32Filled, Warning32Filled } from '@fluentui/react-icons'

import { mshellNames } from '../../../core/mshell/mshell.policy'
import { useSystemStore } from '../../../core/state/system.store'
import { useInstalledShells, useJob } from '../core/recovery.hooks'
import { useRecoveryStore } from '../core/recovery.store'
import { Confirm, Result, Steps } from '../env/parts'

const points = [['batch', 25], ['driver', 70], ['setup', 130]] as const
const steps = ['files', 'registry', 'shells', 'finish'] as const

export function RestoreTool() {
  const { t, i18n } = useTranslation('recovery')
  const shells = useInstalledShells()
  const [now] = useState(() => Date.now())
  const [chosen, setChosen] = useState<string>('batch')
  const [asking, setAsking] = useState(false)
  const [result, setResult] = useState<'done' | 'failed' | null>(null)
  const { job, run } = useJob()
  const { open, write } = useRecoveryStore.getState()

  function restore() {
    setAsking(false)
    run([4, 3, 4, 2], () => {
      const { faults, repairSystem } = useSystemStore.getState()
      // A restore point covers what an update changed, not a missing core.
      faults.forEach(fault => { if (fault.level < 4) repairSystem(fault.shell, fault.level) })
      const failed = useSystemStore.getState().faults.length > 0
      setResult(failed ? 'failed' : 'done')
      write(failed ? 'restoreFailed' : 'restored', { name: t(`restore.points.${chosen}`) })
    })
  }

  if (!shells.length) return <Result icon={<Warning32Filled />} kind="info" title={t('empty.title')}
    actions={<button type="button" data-primary onClick={() => open('reinstall')}>{t('tools.reinstall.title')}</button>}><p>{t('empty.body')}</p></Result>
  if (job) return <div className="rc-page"><p>{t('restore.working')}</p><Steps labels={steps.map(id => t(`restore.steps.${id}`))} job={job} /></div>
  if (result) return <Result icon={result === 'done' ? <CheckmarkCircle32Filled /> : <DismissCircle32Filled />} kind={result === 'done' ? 'good' : 'bad'} title={t(`restore.${result}`)}
    actions={result === 'done' ? <button type="button" data-primary onClick={() => useSystemStore.getState().leaveRecovery('continue')}>{t('restartNow')}</button>
      : <button type="button" data-primary onClick={() => open('shells')}>{t('tools.shells.title')}</button>}><p>{t(`restore.${result}Body`)}</p></Result>
  return <div className="rc-page">
    <p>{t('restore.intro')}</p>
    <div className="rc-points" role="radiogroup" aria-label={t('tools.restore.title')}>{points.map(([id, minutes]) => <label key={id} data-selected={chosen === id}>
      <input type="radio" name="restore-point" checked={chosen === id} onChange={() => setChosen(id)} />
      <span><strong>{t(`restore.points.${id}`)}</strong><small>{t(`restore.kinds.${id}`)}</small></span>
      <time>{new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'medium', timeStyle: 'short' }).format(now - minutes * 60_000)}</time></label>)}</div>
    <h3>{t('restore.affected')}</h3>
    <p>{t('restore.affectedBody', { shells: shells.map(id => mshellNames[id]).join(', ') })}</p>
    <footer><button type="button" data-primary onClick={() => setAsking(true)}>{t('restore.start')}</button></footer>
    {asking && <Confirm title={t('restore.askTitle')} body={t('restore.askBody')} accept={t('restore.start')} cancel={t('cancel')} onAccept={restore} onCancel={() => setAsking(false)} />}
  </div>
}
