import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckmarkCircle32Filled, Warning32Filled } from '@fluentui/react-icons'

import { mshellNames } from '../../../core/mshell/mshell.policy'
import { useSystemStore } from '../../../core/state/system.store'
import { useJob } from '../core/recovery.hooks'
import { useRecoveryStore } from '../core/recovery.store'
import { Result, Steps } from '../env/parts'

const steps = ['disk', 'boot', 'core', 'shells', 'drivers'] as const

export function StartupTool() {
  const { t } = useTranslation('recovery')
  const { job, run } = useJob()
  const [checked, setChecked] = useState(false)
  const faults = useSystemStore(state => state.faults)
  const entry = useSystemStore(state => state.recoveryEntry)
  const installed = useSystemStore(state => state.installedShellSession !== null)
  const { open, write } = useRecoveryStore.getState()
  const fault = faults.find(item => item.shell === null) ?? faults[0]

  const start = useCallback(() => {
    setChecked(false)
    run([2, 2.5, 3, 3, 1.5], () => { setChecked(true); write('startup') })
  }, [run, write])
  // The automatic repair does not wait for anyone.
  const automatic = entry === 'failures'
  useEffect(() => {
    if (!automatic) return
    const timer = window.setTimeout(start, 400)
    return () => window.clearTimeout(timer)
  }, [automatic, start])

  if (!installed) return <Result icon={<Warning32Filled />} kind="info" title={t('empty.title')}
    actions={<button type="button" data-primary onClick={() => open('reinstall')}>{t('tools.reinstall.title')}</button>}><p>{t('empty.body')}</p></Result>
  return <div className="rc-page">
    <p>{t('startup.intro')}</p>
    <Steps labels={steps.map(id => t(`startup.steps.${id}`))} job={job} done={checked ? steps.length : 0} />
    {!job && !checked && <footer><button type="button" data-primary onClick={start}>{t('startup.start')}</button></footer>}
    {checked && (fault
      ? <Result icon={<Warning32Filled />} kind="bad" title={t('startup.found')}
        actions={<><button type="button" data-primary onClick={() => open('shells')}>{t('startup.repair')}</button><button type="button" onClick={() => open('logs')}>{t('tools.logs.title')}</button></>}>
        <p>{t(fault.shell ? 'startup.shell' : 'startup.core', { shell: fault.shell ? mshellNames[fault.shell] : '' })}</p></Result>
      : <Result icon={<CheckmarkCircle32Filled />} kind="good" title={t('startup.good')}
        actions={<button type="button" data-primary onClick={() => useSystemStore.getState().leaveRecovery('continue')}>{t('restartNow')}</button>}>
        <p>{t(automatic ? 'startup.interrupted' : 'startup.goodBody')}</p></Result>)}
  </div>
}
