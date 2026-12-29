import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Add20Regular, CloudCheckmark16Regular, SlideTransition20Regular } from '@fluentui/react-icons'

import { mshellSize } from '../../core/mshell/mshell.catalog'
import { jobProgress, mshellIds, mshellNames } from '../../core/mshell/mshell.policy'
import { shellCatalog } from '../../core/shells/shell.catalog'
import { useSystemStore } from '../../core/state/system.store'
import type { ShellId } from '../../core/types/system.types'
import { Card } from '../shell/apps/SettingsCard'
import { useMShellSize } from './mshell.format'
import { useMShellUI } from './mshell.ui'
import { ShellArt } from './ShellArt'

const UNINSTALL_TIME = 2400

/* Settings > System > Manage your Windows experiences. */
export function ExperiencesPage() {
  const { t } = useTranslation(['desktop', 'shells'])
  const size = useMShellSize()
  const active = useSystemStore(state => state.activeShell)
  const shells = useSystemStore(state => state.shells)
  const job = useSystemStore(state => state.mshellJob)
  const hidden = useSystemStore(state => state.mshellHidden)
  const backups = useSystemStore(state => state.mshellBackups)
  const style = useSystemStore(state => state.mshellStyle)
  const { setMShellStyle, showMShell, removeMShell } = useSystemStore.getState()
  const { ask, open } = useMShellUI.getState()
  const [asking, setAsking] = useState<ShellId | null>(null)
  const [removing, setRemoving] = useState<ShellId | null>(null)
  const installed = mshellIds.filter(id => id === active || shells[id] === 'ready')

  function uninstall(id: ShellId) {
    setAsking(null)
    setRemoving(id)
    window.setTimeout(() => { removeMShell(id); setRemoving(null) }, UNINSTALL_TIME)
  }

  return <>
    <p className="mshell-page-intro">{t('mshell.settings.intro')}</p>
    <h3 className="mshell-page-title">{t('mshell.settings.installed')}
      <span>{size(installed.reduce((sum, id) => sum + mshellSize(id), 0))}</span></h3>
    {installed.map(id => {
      const current = id === active
      const busy = removing === id
      return <section key={id} className="mshell-experience" data-busy={busy}>
        <div className="mshell-experience-art"><ShellArt shell={id} /></div>
        <div className="mshell-experience-text">
          <strong>{mshellNames[id]}</strong>
          <small>{t(`shells:categories.${shellCatalog[id].category}`)} · {size(mshellSize(id))}</small>
          <small>{t(busy ? 'mshell.settings.removing' : current ? 'mshell.state.active' : hidden.includes(id) ? 'mshell.settings.hidden' : 'mshell.state.ready')}
            {backups.includes(id) && <><CloudCheckmark16Regular />{t('mshell.settings.backup')}</>}</small>
        </div>
        {!current && <div className="mshell-experience-actions">
          <button type="button" data-primary disabled={busy} onClick={() => ask(id)}>{t('mshell.settings.switch')}</button>
          <button type="button" disabled={busy} onClick={() => showMShell(id, hidden.includes(id))}>
            {t(hidden.includes(id) ? 'mshell.settings.show' : 'mshell.settings.hide')}</button>
          <button type="button" disabled={busy || removing !== null} aria-expanded={asking === id}
            onClick={() => setAsking(asking === id ? null : id)}>{t('mshell.settings.remove')}</button>
        </div>}
        {asking === id && <div className="mshell-experience-confirm" role="alertdialog" aria-label={t('mshell.settings.remove')}>
          <p>{t('mshell.settings.removeBody', { shell: mshellNames[id], size: size(mshellSize(id)) })}</p>
          <button type="button" data-primary autoFocus onClick={() => uninstall(id)}>{t('mshell.settings.remove')}</button>
          <button type="button" onClick={() => setAsking(null)}>{t('mshell.ask.cancel')}</button>
        </div>}
      </section>
    })}
    {installed.length === 1 && !job && <p className="mshell-page-intro">{t('mshell.settings.single')}</p>}
    <h3 className="mshell-page-title">{t('mshell.settings.more')}</h3>
    <Card icon={<Add20Regular />} title={t('mshell.settings.add')}
      body={job ? t('mshell.settings.preparing', { shell: mshellNames[job.target], percent: Math.floor(jobProgress(job) * 100) }) : t('mshell.settings.addBody')}
      onClick={() => open('store')} />
    <Card icon={<SlideTransition20Regular />} title={t('mshell.settings.transition')} body={t('mshell.settings.transitionBody')}>
      <select value={style} aria-label={t('mshell.settings.transition')}
        onChange={event => setMShellStyle(event.target.value === 'morph' ? 'morph' : 'standard')}>
        <option value="standard">{t('mshell.settings.standard')}</option>
        <option value="morph">{t('mshell.settings.morph')}</option>
      </select>
    </Card>
  </>
}
