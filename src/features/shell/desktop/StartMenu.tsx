import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronRight12Regular, Mic24Regular, Search24Regular } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../core/desktop.store'
import { shellIcon } from '../core/shell.assets'
import { extraApps, startApps, systemTools, useInstalledApps, type StartApp } from './shell-apps'

export function StartMenu({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('desktop')
  const name = useSystemStore(state => state.userAccount?.displayName)
  const [query, setQuery] = useState('')
  const [all, setAll] = useState(false)
  const { open, announce } = useDesktopStore.getState()
  const search = query.trim().toLocaleLowerCase()
  const installed = useInstalledApps()
  const everything = [...startApps, ...extraApps, ...installed]

  const apps = search
    ? [...everything, ...systemTools].filter(app => app.id === search || t(`apps.${app.id}`).toLocaleLowerCase().includes(search))
    : all
      ? everything.toSorted((a, b) => t(`apps.${a.id}`).localeCompare(t(`apps.${b.id}`)))
      : [...startApps, ...installed]

  function launch(app: StartApp) {
    if (app.opens) open(app.opens, app.param)
    else announce(app.id)
    onClose()
  }

  function searchWeb() {
    open('edge', query.trim())
    onClose()
  }

  return (
    <section className="x10-start" aria-label={t('taskbar.start')}>
      <form className="x10-start-head" onSubmit={event => {
        event.preventDefault()
        if (!search) return
        if (apps[0]) launch(apps[0])
        else searchWeb()
      }}>
        <label>
          <Search24Regular />
          <input autoFocus value={query} placeholder={t('start.search')} aria-label={t('start.search')}
            spellCheck={false} autoComplete="off" onChange={event => setQuery(event.target.value)} />
          <Mic24Regular />
        </label>
      </form>
      <div className="x10-start-apps" data-scroll={all || !!search || installed.length > 0}>
        <header>
          <h2>{t(search ? 'start.results' : 'start.apps')}</h2>
          {!search && <button type="button" onClick={() => setAll(!all)}>{t(all ? 'start.less' : 'start.all')}</button>}
        </header>
        <div className="x10-start-grid">
          {apps.map(app => (
            <button key={app.id} type="button" onClick={() => launch(app)}>
              <img src={shellIcon(app.icon)} alt="" draggable={false} />
              <span>{t(`apps.${app.id}`)}</span>
            </button>
          ))}
        </div>
        {search && <button type="button" className="x10-start-web" onClick={searchWeb}>
          <img src={shellIcon('edge')} alt="" />{t('start.web', { query: query.trim() })}
        </button>}
      </div>
      {!all && !search && <div className="x10-start-recent">
        <h2>{t('start.recent')}</h2>
        <button type="button" onClick={() => { open('get-started'); onClose() }}>
          <img src={shellIcon('word')} alt="" />
          <span>{t('start.welcome')}<small>OneDrive <ChevronRight12Regular /></small></span>
          <time>{t('start.ago', { seconds: 16 })}</time>
        </button>
        <button type="button" onClick={() => { open('notes'); onClose() }}>
          <img src={shellIcon('onenote')} alt="" />
          <span>{t('start.notebook', { name })}
            <small>OneDrive <ChevronRight12Regular /> {t('files.documents')}</small></span>
          <time>{t('start.ago', { seconds: 15 })}</time>
        </button>
      </div>}
    </section>
  )
}
