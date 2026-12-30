import { Component, type ReactNode } from 'react'

import { i18n } from '../../core/i18n'
import { restartSimulation } from './resume'
import '../ending/ending.css'

/* What was saved could stop a later version of the project from starting.
   Reloading would only repeat it: this is the way out. */
export class SimulationGuard extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }

  static getDerivedStateFromError() { return { broken: true } }

  render() {
    if (!this.state.broken) return this.props.children
    return <main className="wcos-ending" data-broken="true" role="alert">
      <h1>{i18n.t('ending:broken.title')}</h1>
      <p>{i18n.t('ending:broken.body')}</p>
      <footer>
        <button type="button" onClick={() => window.location.reload()}>{i18n.t('ending:broken.retry')}</button>
        <button type="button" data-primary onClick={restartSimulation}>{i18n.t('ending:restart')}</button>
      </footer>
    </main>
  }
}
