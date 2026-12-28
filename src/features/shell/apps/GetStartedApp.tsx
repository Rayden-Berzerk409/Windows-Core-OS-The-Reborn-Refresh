import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft20Regular, ChevronRight20Regular, Home20Regular } from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { popularApps, popularSites, type PopularAppId } from '../core/catalog'
import { useDesktopStore } from '../core/desktop.store'
import type { ShellWindow } from '../core/desktop.types'
import { shellAssets, shellIcon } from '../core/shell.assets'
import { TitleBar } from '../desktop/TitleBar'
import { TaskbarIllustration } from './TaskbarIllustration'
import { ThemesIllustration } from './ThemesIllustration'

const pages = ['welcome', 'apps', 'sites', 'appearance', 'update', 'done'] as const
type PageId = typeof pages[number]

/* These get their content from the network: a skeleton shows the first time. */
const remote: readonly PageId[] = ['apps', 'sites', 'appearance']
const LOADING = 1300
const LOADING_EXPRESS = 600

export function GetStartedApp({ window: win }: { window: ShellWindow }) {
  const { t } = useTranslation('desktop')
  const name = useSystemStore(state => state.userAccount?.displayName)?.trim().split(/\s+/)[0]
  const picture = useSystemStore(state => state.preferences.accountPicture) ?? defaultPicture
  const express = useSystemStore(state => state.preferences.experienceMode === 'express')
  const theme = useDesktopStore(state => state.theme)
  const installs = useDesktopStore(state => state.installs)
  const pinnedSites = useDesktopStore(state => state.pinnedSites)
  const { open, announce, install, pinSite } = useDesktopStore.getState()
  const [index, setIndex] = useState(0)
  const [loaded, setLoaded] = useState<readonly PageId[]>([])
  const [chosen, setChosen] = useState<readonly PopularAppId[]>([])
  const page = pages[index]
  const loading = remote.includes(page) && !loaded.includes(page)

  useEffect(() => {
    if (!loading) return
    const timer = window.setTimeout(() => setLoaded(list => [...list, page]), express ? LOADING_EXPRESS : LOADING)
    return () => window.clearTimeout(timer)
  }, [loading, page, express])

  function go(next: number) {
    // As in Windows, the chosen apps install when leaving their page.
    if (page === 'apps' && chosen.length) {
      install(chosen)
      setChosen([])
    }
    setIndex(next)
  }

  const primary = (label: string, run: () => void) =>
    <button type="button" data-primary onClick={run}>{label}</button>

  const actions: Record<PageId, ReactNode> = {
    welcome: primary(t('getStarted.welcome.action'), () => go(1)),
    apps: <button type="button" className="x10-gs-link" onClick={() => announce('store')}>
      <img src={shellIcon(theme === 'dark' ? 'store-light' : 'store')} alt="" />{t('getStarted.apps.action')}</button>,
    sites: null,
    appearance: primary(t('getStarted.appearance.action'), () => open('settings', 'personalization')),
    update: primary(t('getStarted.update.action'), () => open('settings', 'update')),
    done: primary(t('getStarted.done.action'), () => open('edge', 'https://aka.ms/windows-tips')),
  }

  function visual(): ReactNode {
    switch (page) {
      case 'welcome': return <img className="x10-gs-laptop" src={shellAssets.getStarted.laptop[theme]} alt="" draggable={false} />
      case 'apps': return <div className="x10-gs-apps">{popularApps.map(({ id, url }) => {
        const label = t(`getStarted.apps.items.${id}.name`)
        return <div key={id} className="x10-gs-card">
          <img src={shellIcon(id)} alt="" draggable={false} />
          <div><h3>{label}</h3><p>{t(`getStarted.apps.items.${id}.body`)}{' '}
            <button type="button" className="x10-gs-link" onClick={() => open('edge', url)}
              aria-label={`${t('getStarted.more')}: ${label}`}>{t('getStarted.more')}</button></p></div>
          {installs[id] ? <span className="x10-gs-badge" role="status">{t(`getStarted.${installs[id]}`)}</span>
            : <input type="checkbox" aria-label={label} checked={chosen.includes(id)} onChange={() =>
              setChosen(chosen.includes(id) ? chosen.filter(item => item !== id) : [...chosen, id])} />}
        </div>
      })}</div>
      case 'sites': return <div className="x10-gs-sites">
        <TaskbarIllustration site={pinnedSites.at(-1)} />
        <h2>{t('getStarted.sites.choose')}</h2>
        <div>{popularSites.map(site => <label key={site.id} className="x10-gs-card">
          <img src={shellIcon(site.id)} alt="" draggable={false} /><span>{site.name}</span>
          <input type="checkbox" checked={pinnedSites.includes(site.id)} onChange={() => pinSite(site.id)} />
        </label>)}</div>
      </div>
      case 'appearance': return <ThemesIllustration />
      case 'update': return <img className="x10-gs-update" src={shellAssets.getStarted.update} alt="" draggable={false} />
      case 'done': return <div className="x10-gs-wallpaper" style={{ backgroundImage: `url("${shellAssets.wallpaper}")` }} />
    }
  }

  return <>
    <TitleBar window={win}><span>{t('apps.get-started')}</span></TitleBar>
    <div className="x10-getstarted">
      {loading
        ? <div key="loading" className="x10-gs-skeleton" role="status" aria-label={t('getStarted.loading')}>
          <div><i /><i /><i /><i /><i /></div><i /></div>
        : <article key={page} data-page={page}>
          <div className="x10-gs-text">
            <h1>{t(page === 'welcome' && !name ? 'getStarted.welcome.anonymous' : `getStarted.${page}.title`, { name })}</h1>
            <p>{t(`getStarted.${page}.body`)}</p>
            {actions[page]}
          </div>
          <div className="x10-gs-visual">{visual()}</div>
        </article>}
      <footer>
        <button type="button" aria-label={t('getStarted.home')} title={t('getStarted.home')}
          disabled={loading || !index} onClick={() => go(0)}><Home20Regular /></button>
        <img src={picture} alt="" />
        <button type="button" aria-label={t('window.back')} title={t('window.back')}
          disabled={loading || !index} onClick={() => go(index - 1)}><ChevronLeft20Regular /></button>
        <button type="button" aria-label={t('getStarted.next')} title={t('getStarted.next')}
          disabled={loading || index === pages.length - 1} onClick={() => go(index + 1)}><ChevronRight20Regular /></button>
      </footer>
    </div>
  </>
}
