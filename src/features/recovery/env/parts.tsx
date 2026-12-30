import type { ReactNode } from 'react'
import { CheckmarkCircle20Filled, Circle20Regular, SpinnerIos20Regular } from '@fluentui/react-icons'

import type { Job } from '../core/recovery.hooks'

/* The steps of a task with their state, and one bar for all of them. */
export function Steps({ labels, job, done = 0 }: { labels: readonly string[]; job: Job | null; done?: number }) {
  const at = job ? job.step : done
  return <div className="rc-steps" role="status">
    <ol>{labels.map((label, index) => <li key={label} data-state={index < at ? 'done' : job && index === at ? 'now' : 'next'}>
      {index < at ? <CheckmarkCircle20Filled /> : job && index === at ? <SpinnerIos20Regular className="rc-spin" /> : <Circle20Regular />}{label}</li>)}</ol>
    <progress value={job ? job.progress : done / labels.length} />
  </div>
}

export function Result({ icon, kind, title, children, actions }: {
  icon: ReactNode; kind: 'good' | 'bad' | 'info'; title: string; children?: ReactNode; actions?: ReactNode
}) {
  return <div className="rc-result" data-kind={kind} role="status">{icon}<div><h3>{title}</h3>{children}{actions && <footer>{actions}</footer>}</div></div>
}

export function Confirm({ title, body, accept, cancel, onAccept, onCancel, danger = false, children }: {
  title: string; body: string; accept: string; cancel: string; onAccept: () => void; onCancel: () => void; danger?: boolean; children?: ReactNode
}) {
  return <div className="rc-modal" data-inside onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); onCancel() } }}>
    <section className="rc-dialog" role="alertdialog" aria-modal="true" aria-label={title}><h2>{title}</h2><p>{body}</p>{children}
      <footer><button type="button" autoFocus onClick={onCancel}>{cancel}</button>
        <button type="button" data-primary data-danger={danger} onClick={onAccept}>{accept}</button></footer></section></div>
}
