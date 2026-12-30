import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowDownload24Regular, CheckmarkCircle20Filled, Checkmark16Filled, Circle20Regular,
  Dismiss24Regular, Wifi124Regular, WifiOff24Regular,
} from '@fluentui/react-icons'

import { mshellComponents, mshellSize } from '../../core/mshell/mshell.catalog'
import { durations, jobProgress, mshellIds, mshellNames, stageDuration, stages, type Job } from '../../core/mshell/mshell.policy'
import { shellCatalog } from '../../core/shells/shell.catalog'
import { useSystemStore } from '../../core/state/system.store'
import type { ShellId } from '../../core/types/system.types'
import { useShellNetwork } from '../shell/core/shell.hooks'
import { useMShellUI } from './mshell.ui'
import { useMShellSize } from './mshell.format'
import { ShellArt } from './ShellArt'

const steps = stages.filter(stage => stage !== 'staged')
const features = ['a', 'b', 'c'] as const

/* What the download is doing, as consoles tell it. */
function Preparation({ job, online }: { job: Job; online: boolean }) {
  const { t } = useTranslation('desktop')
  const size = useMShellSize()
  const position = stages.indexOf(job.stage)
  const percent = Math.floor(jobProgress(job) * 100)
  const done = job.elapsed / stageDuration(job)
  const paused = job.stage === 'downloading' && !online
  const total = mshellSize(job.target)
  const values = {
    shell: mshellNames[job.target],
    done: size(total * done), total: size(total),
    seconds: Math.max(1, Math.ceil((stageDuration(job) - job.elapsed) / 1000)),
    // The components are handled one after another.
    component: t(`mshell.components.${mshellComponents[job.target][Math.min(2, Math.floor(done * 3))][0]}`),
  }
  return (
    <div className="mshell-prepare" data-paused={paused}>
      <div className="mshell-prepare-head">
        <strong>{t(paused ? 'mshell.paused' : `mshell.stage.${job.stage}`, values)}</strong><span>{percent}%</span>
      </div>
      <div className="mshell-prepare-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
        aria-label={t('mshell.preparing', values)}>{steps.map(stage => {
          // One stretch per step, as long as the time it takes.
          const at = stages.indexOf(stage)
          return <span key={stage} style={{ flex: durations[stage] }}>
            <i style={{ width: `${at < position ? 100 : at === position ? done * 100 : 0}%` }} /></span>
        })}</div>
      <p>{t(paused ? 'mshell.pausedBody' : `mshell.detail.${job.stage}`, values)}</p>
      <ol>{steps.map(stage => {
        const at = stages.indexOf(stage)
        return <li key={stage} data-state={at < position ? 'done' : at === position ? 'now' : 'next'}>
          {at < position ? <CheckmarkCircle20Filled /> : <Circle20Regular />}{t(`mshell.step.${stage}`)}</li>
      })}</ol>
    </div>
  )
}

/* "New shell": a full screen catalogue in the manner of a game console. */
export function ShellStore() {
  const { t } = useTranslation(['desktop', 'shells'])
  const size = useMShellSize()
  const network = useShellNetwork()
  const active = useSystemStore(state => state.activeShell)
  const shells = useSystemStore(state => state.shells)
  const job = useSystemStore(state => state.mshellJob)
  const hidden = useSystemStore(state => state.mshellHidden)
  const { beginMShellJob, cancelMShellJob, showMShell } = useSystemStore.getState()
  const { ask, back, close, open } = useMShellUI.getState()
  const [selected, setSelected] = useState<ShellId>(() =>
    job?.target ?? hidden.at(-1) ?? mshellIds.find(id => id !== active && shells[id] !== 'ready') ?? mshellIds[0])
  const [reviewing, setReviewing] = useState(false)
  const shelf = useRef<HTMLDivElement>(null)

  const online = !!network.connection?.internetAvailable
  const name = mshellNames[selected]
  const working = job?.target === selected ? job : null
  const ready = shells[selected] === 'ready'
  const metadata = shellCatalog[selected]
  const select = (id: ShellId) => { setSelected(id); setReviewing(false) }

  function stateOf(id: ShellId) {
    if (id === active) return t('mshell.state.active')
    if (job?.target === id) return t('mshell.state.working', { percent: Math.floor(jobProgress(job) * 100) })
    return t(shells[id] === 'ready' ? 'mshell.state.ready' : 'mshell.state.available')
  }

  function move(step: number) {
    const next = mshellIds[(mshellIds.indexOf(selected) + step + mshellIds.length) % mshellIds.length]
    select(next)
    shelf.current?.querySelector<HTMLElement>(`[data-id="${next}"]`)?.focus()
  }

  function body() {
    if (working) return <>
      <Preparation job={working} online={online} />
      <div className="mshell-actions">
        <button type="button" data-primary onClick={close}>{t('mshell.keepUsing')}</button>
        {!online && <button type="button" disabled={network.busy} onClick={() => network.join()}>{t('mshell.connect')}</button>}
        <button type="button" onClick={cancelMShellJob}>{t('mshell.cancelJob')}</button>
      </div>
    </>
    if (reviewing) return <div className="mshell-review">
      <h3>{t('mshell.review.title')}</h3>
      <p>{t('mshell.review.body', { shell: name })}</p>
      <ul>{mshellComponents[selected].map(([id, megabytes]) =>
        <li key={id}><span>{t(`mshell.components.${id}`)}</span><span>{size(megabytes)}</span></li>)}
        <li><strong>{t('mshell.review.total')}</strong><strong>{size(mshellSize(selected))}</strong></li></ul>
      {!online && <p role="status" className="mshell-offline"><WifiOff24Regular />{t('mshell.offline')}</p>}
      <div className="mshell-actions">
        <button type="button" data-primary autoFocus onClick={() => { if (beginMShellJob(selected)) setReviewing(false) }}>{t('mshell.review.accept')}</button>
        <button type="button" onClick={() => setReviewing(false)}>{t('mshell.review.decline')}</button>
      </div>
    </div>
    return <>
      <p className="mshell-description">{t(`shells:${metadata.descriptionKey.slice('shells:'.length)}`)}</p>
      <ul className="mshell-features">{features.map(id =>
        <li key={id}><Checkmark16Filled />{t(`mshell.features.${selected}.${id}`)}</li>)}</ul>
      <p className="mshell-facts"><span>{size(mshellSize(selected))}</span><span>{metadata.architecture}</span><span>{stateOf(selected)}</span></p>
      <div className="mshell-actions">
        {selected === active && <button type="button" data-primary onClick={close}>{t('mshell.keepUsing')}</button>}
        {ready && hidden.includes(selected) && <button type="button" data-primary
          onClick={() => { showMShell(selected, true); open('overview') }}>{t('mshell.show')}</button>}
        {ready && <button type="button" data-primary={!hidden.includes(selected) || undefined} onClick={() => ask(selected)}>{t('mshell.switchTo', { shell: name })}</button>}
        {selected !== active && !ready && <button type="button" data-primary disabled={!!job} onClick={() => setReviewing(true)}>
          <ArrowDownload24Regular />{t('mshell.get')}</button>}
        {selected !== active && !ready && job && <span role="status">{t('mshell.busy', { shell: mshellNames[job.target] })}</span>}
      </div>
    </>
  }

  return (
    <section className="mshell-store" role="dialog" aria-modal="true" aria-label={t('mshell.title')}>
      <div key={selected} className="mshell-store-back" data-shell={selected}><ShellArt shell={selected} backdrop /></div>
      <header>
        <h1>{t('mshell.title')}</h1>
        <span>{online ? <Wifi124Regular /> : <WifiOff24Regular />}{network.name ?? t('network.disconnected')}</span>
        <button type="button" aria-label={t('mshell.close')} title={t('mshell.close')} onClick={back}><Dismiss24Regular /></button>
      </header>
      <div className="mshell-stage">
        <div className="mshell-info" key={`${selected}-${reviewing}`}>
          <span className="mshell-eyebrow">{t(`shells:categories.${metadata.category}`)}</span>
          <h2>{name}</h2>
          {body()}
        </div>
        <div className="mshell-hero" key={selected}><ShellArt shell={selected} large /></div>
      </div>
      <div ref={shelf} className="mshell-shelf" onKeyDown={event => {
        if (event.key === 'ArrowRight') move(1)
        else if (event.key === 'ArrowLeft') move(-1)
      }}>
        {mshellIds.map(id => <button key={id} type="button" data-id={id} aria-pressed={id === selected}
          autoFocus={id === selected} onClick={() => select(id)}>
          <span className="mshell-shelf-art"><ShellArt shell={id} />
            {job?.target === id && <i style={{ width: `${jobProgress(job) * 100}%` }} />}</span>
          <strong>{mshellNames[id]}</strong><small>{stateOf(id)}</small>
        </button>)}
      </div>
    </section>
  )
}
