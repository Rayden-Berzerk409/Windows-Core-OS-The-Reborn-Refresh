import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BoxCheckmark24Regular, CheckmarkCircle16Filled, CheckmarkCircle32Filled, DismissCircle32Filled, ErrorCircle16Filled, HardDrive24Regular,
  ShieldCheckmark24Regular, Warning32Filled, Wrench24Regular, Album24Regular,
} from '@fluentui/react-icons'

import { mshellNames } from '../../../core/mshell/mshell.policy'
import type { RepairLevel } from '../../../core/recovery'
import { useSystemStore } from '../../../core/state/system.store'
import type { ShellId } from '../../../core/types/system.types'
import { ShellArt } from '../../mshell/ShellArt'
import { useInstalledShells, useJob } from '../core/recovery.hooks'
import { useRecoveryStore } from '../core/recovery.store'
import { Confirm, Result, Steps } from '../env/parts'

const levels = [[1, Wrench24Regular], [2, BoxCheckmark24Regular], [3, ShieldCheckmark24Regular], [4, Album24Regular], [5, HardDrive24Regular]] as const
const times = { 1: [2, 3, 2], 2: [2, 4, 4, 3], 3: [3, 5, 5, 2] } as const
type Local = keyof typeof times

/* From the least invasive repair to a clean installation: not every problem
   needs to install Windows again. */
export function ShellsTool() {
  const { t } = useTranslation('recovery')
  const shells = useInstalledShells()
  const faults = useSystemStore(state => state.faults)
  const [chosen, setChosen] = useState<ShellId | null | undefined>(undefined)
  const [tried, setTried] = useState<readonly string[]>([])
  const [working, setWorking] = useState<Local>(1)
  const [asking, setAsking] = useState(false)
  const [result, setResult] = useState<'fixed' | 'failed' | 'healthy' | null>(null)
  const { job, run } = useJob()
  const { open, write } = useRecoveryStore.getState()

  if (!shells.length) return <Result icon={<Warning32Filled />} kind="info" title={t('empty.title')}
    actions={<button type="button" data-primary onClick={() => open('reinstall')}>{t('tools.reinstall.title')}</button>}><p>{t('empty.body')}</p></Result>

  const first = faults.find(item => item.shell === null) ?? faults[0]
  const target = chosen === undefined ? first ? first.shell : shells[0] : chosen
  const name = target ? mshellNames[target] : t('shells.core')
  const broken = (shell: ShellId | null) => faults.some(item => item.shell === shell)
  const key = (level: RepairLevel) => `${target}-${level}`
  const local: readonly RepairLevel[] = target ? [1, 2] : [3]
  const suggested = broken(target) ? local.find(level => !tried.includes(key(level))) ?? 4 : null
  const pick = (shell: ShellId | null) => { setChosen(shell); setResult(null) }

  function start(level: Local) {
    const sick = broken(target)
    setAsking(false); setWorking(level); setResult(null)
    // The repaired one stays on screen, although it is no longer the first problem.
    setChosen(target)
    run(times[level], () => {
      const fixed = useSystemStore.getState().repairSystem(target, level)
      setTried(list => [...list, `${target}-${level}`])
      setResult(!sick ? 'healthy' : fixed ? 'fixed' : 'failed')
      write(sick ? fixed ? 'repaired' : 'notRepaired' : 'healthy', { name, level: String(level) })
    })
  }

  return <div className="rc-split">
    <nav aria-label={t('shells.targets')}>
      {shells.map(id => <button key={id} type="button" aria-pressed={target === id} disabled={!!job} onClick={() => pick(id)}>
        <span className="rc-thumb"><ShellArt shell={id} /></span><span><strong>{mshellNames[id]}</strong>
          <small data-bad={broken(id)}>{broken(id) ? <ErrorCircle16Filled /> : <CheckmarkCircle16Filled />}{t(broken(id) ? 'health.bad' : 'health.good')}</small></span></button>)}
      <button type="button" aria-pressed={target === null} disabled={!!job} onClick={() => pick(null)}>
        <span className="rc-thumb" data-core><ShieldCheckmark24Regular /></span><span><strong>{t('shells.core')}</strong>
          <small data-bad={broken(null)}>{broken(null) ? <ErrorCircle16Filled /> : <CheckmarkCircle16Filled />}{t(broken(null) ? 'health.bad' : 'health.good')}</small></span></button>
    </nav>
    <div className="rc-page">
      <h3>{name}</h3>
      {job ? <Steps labels={times[working].map((_, index) => t(`shells.steps.${working}.${index}`))} job={job} /> : <>
        {result ? <Result kind={result === 'failed' ? 'bad' : 'good'} icon={result === 'failed' ? <DismissCircle32Filled /> : <CheckmarkCircle32Filled />}
          title={t(`shells.${result}`, { name })} actions={result === 'fixed' &&
            <button type="button" data-primary onClick={() => useSystemStore.getState().leaveRecovery('continue', target ?? undefined)}>{t('restartNow')}</button>}>
          <p>{t(`shells.${result}Body`)}</p></Result> : <p>{t(broken(target) ? 'shells.introBad' : 'shells.intro')}</p>}
        <ul className="rc-levels">{levels.map(([level, Icon]) => {
          const own = local.includes(level) || level > 3
          return <li key={level} data-level={level} data-suggested={suggested === level}>
            <Icon /><span><strong>{t('shells.level', { level })} · {t(`shells.levels.${level}.title`)}{suggested === level && <em>{t('shells.suggested')}</em>}</strong>
              <small>{t(`shells.levels.${level}.body`)}</small></span>
            <button type="button" data-primary={suggested === level || undefined} disabled={!own} onClick={() => {
              if (level > 3) open('reinstall')
              else if (level === 2) setAsking(true)
              else start(level as Local)
            }}>{t(own ? 'shells.run' : target ? 'shells.onlyCore' : 'shells.onlyShell')}</button></li>
        })}</ul></>}
    </div>
    {asking && <Confirm title={t('shells.askTitle', { name })} body={t('shells.askBody')} accept={t('shells.run')} cancel={t('cancel')}
      onAccept={() => start(2)} onCancel={() => setAsking(false)} />}
  </div>
}
