import { Fragment, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Add16Regular, ArrowClockwise20Regular, ArrowLeft20Regular, ArrowRight20Regular,
  Dismiss12Regular, Home20Regular, LockClosed16Regular, Open16Regular, Search20Regular,
  Star20Filled, Star20Regular,
} from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../core/desktop.store'
import type { ShellWindow } from '../core/desktop.types'
import { shellAssets, shellIcon } from '../core/shell.assets'
import { useShellNetwork } from '../core/shell.hooks'
import { TitleBar } from '../desktop/TitleBar'

const NEW_TAB = 'edge://newtab'
const WALLPAPER = 'wcos://wallpaper'

interface Tab {
  readonly id: number
  readonly history: readonly string[]
  readonly position: number
  readonly visit: number
}

let tabs = 0
const createTab = (address = NEW_TAB): Tab =>
  ({ id: ++tabs, history: [address], position: 0, visit: 0 })

function resolve(value: string): string {
  const text = value.trim()
  if (!text) return NEW_TAB
  if (/^(edge|wcos):\/\//.test(text) || /^https?:\/\//i.test(text)) return text
  if (/^[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(text)) return `https://${text}`
  return `edge://search?q=${encodeURIComponent(text)}`
}

const queryOf = (address: string) =>
  address.startsWith('edge://search?q=') ? decodeURIComponent(address.slice(16)) : null

function hostOf(address: string): string {
  try { return new URL(address).hostname } catch { return address }
}

/* Only pages that allow it can be shown inside the virtual browser. */
const embeddable = (address: string) => /^https:\/\/([a-z-]+\.)?(m\.)?wikipedia\.org(\/|$)/i.test(address)

export function EdgeApp({ window: win }: { window: ShellWindow }) {
  const { close, open } = useDesktopStore.getState()
  return <EdgeBrowser address={win.param} onClose={() => close(win.id)} onNetwork={() => open('settings', 'network')}
    frame={(tabs, page) => <><TitleBar window={win}>{tabs}</TitleBar>{page}</>} />
}

/* A page that the virtual device serves by itself. */
export interface LocalSite {
  /* The canonical address, or null if the site is another one. */
  readonly match: (value: string) => string | null
  readonly title: string
  readonly page: ReactNode
}

/* The browser without its window: each shell gives it a frame. */
export function EdgeBrowser({ address: first, wallpaper = shellAssets.wallpaper, site, onClose, onNetwork, frame }: {
  address?: string | null
  wallpaper?: string
  site?: LocalSite
  onClose: () => void
  onNetwork: () => void
  frame: (tabs: ReactNode, page: ReactNode) => ReactNode
}) {
  const { t } = useTranslation('desktop')
  const language = useSystemStore(state => state.preferences.displayLanguage.slice(0, 2))
  const { connection } = useShellNetwork()
  const locate = (value: string) => site?.match(value) ?? resolve(value)
  const [list, setList] = useState<readonly Tab[]>(() => [createTab(first ? locate(first) : NEW_TAB)])
  const [current, setCurrent] = useState(() => list[0].id)
  const [draft, setDraft] = useState<string | null>(null)
  const [saved, setSaved] = useState<readonly string[]>([])

  const tab = list.find(item => item.id === current) ?? list[0]
  const address = tab.history[tab.position]
  const query = queryOf(address)
  const wikipedia = `https://${language}.wikipedia.org/`
  const title = (value: string) => value === NEW_TAB ? t('edge.newTab')
    : value === WALLPAPER ? t('files.wallpaper') : site?.match(value) ? site.title : queryOf(value) ?? hostOf(value)

  const links = [
    { name: 'Wikipedia', letter: 'W', run: () => visit(wikipedia) },
    { name: 'Microsoft', icon: 'store', run: () => visit('https://www.microsoft.com/') },
    { name: 'Bing', letter: 'b', run: () => visit('https://www.bing.com/') },
    { name: 'GitHub', letter: 'G', run: () => visit('https://github.com/') },
  ]

  function change(patch: (tab: Tab) => Tab) {
    setList(list.map(item => item.id === tab.id ? patch(item) : item))
    setDraft(null)
  }

  function visit(value: string) {
    const next = locate(value)
    change(item => ({
      ...item,
      history: [...item.history.slice(0, item.position + 1), next],
      position: item.position + 1,
    }))
  }

  function add() {
    const next = createTab()
    setList([...list, next])
    setCurrent(next.id)
    setDraft(null)
  }

  function remove(id: number) {
    if (list.length === 1) return onClose()
    const index = list.findIndex(item => item.id === id)
    const rest = list.filter(item => item.id !== id)
    setList(rest)
    if (id === tab.id) setCurrent(rest[Math.min(index, rest.length - 1)].id)
    setDraft(null)
  }

  const external = (url: string, label: string) =>
    <a href={url} target="_blank" rel="noopener noreferrer"><Open16Regular />{label}</a>

  function page() {
    if (address === WALLPAPER) return <div className="x10-edge-image"><img src={shellAssets.wallpaper} alt={t('files.wallpaper')} /></div>
    if (site?.match(address)) return <Fragment key={`${tab.id}-${tab.visit}`}>{site.page}</Fragment>
    if (!connection) return <div className="x10-edge-message">
      <h2>{t('edge.offline')}</h2><p>{t('edge.offlineBody')}</p>
      <button type="button" onClick={onNetwork}>{t('edge.offlineAction')}</button></div>
    if (address === NEW_TAB) return <div className="x10-edge-home" style={{ backgroundImage: `url("${wallpaper}")` }}>
      <form onSubmit={event => {
        event.preventDefault()
        visit(String(new FormData(event.currentTarget).get('q') ?? ''))
      }}><Search20Regular /><input name="q" placeholder={t('edge.search')} aria-label={t('edge.search')} autoComplete="off" /></form>
      <div>{links.map(link => <button key={link.name} type="button" onClick={link.run}>
        <span>{link.icon ? <img src={shellIcon(link.icon)} alt="" /> : link.letter}</span>{link.name}</button>)}</div>
    </div>
    if (query !== null) {
      const encoded = encodeURIComponent(query)
      return <div className="x10-edge-results">
        <h2>{t('edge.results', { query })}</h2>
        <article><small>{hostOf(wikipedia)}</small>
          <button type="button" onClick={() => visit(`${wikipedia}w/index.php?search=${encoded}`)}>{t('edge.wikipedia', { query })}</button>
          <p>{t('edge.wikipediaBody')}</p></article>
        <article><small>www.bing.com</small>
          {external(`https://www.bing.com/search?q=${encoded}`, t('edge.bing', { query }))}
          <p>{t('edge.bingBody')}</p></article>
      </div>
    }
    if (embeddable(address)) return <iframe key={`${tab.id}-${tab.visit}-${address}`} src={address} title={title(address)}
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="no-referrer" />
    return <div className="x10-edge-message">
      <h2>{hostOf(address)}</h2><p>{t('edge.externalBody')}</p>
      {/^https?:/i.test(address) && external(address, t('edge.external'))}</div>
  }

  return frame(
      <div className="x10-tabs" role="tablist">
        {list.map(item => {
          const value = item.history[item.position]
          return <div key={item.id} role="tab" tabIndex={0} aria-selected={item.id === tab.id}
            onClick={() => { setCurrent(item.id); setDraft(null) }}
            onKeyDown={event => { if (event.key === 'Enter') setCurrent(item.id) }}>
            <img src={shellIcon('edge')} alt="" /><span>{title(value)}</span>
            <button type="button" aria-label={t('edge.closeTab')} onClick={event => { event.stopPropagation(); remove(item.id) }}><Dismiss12Regular /></button>
          </div>
        })}
        <button type="button" aria-label={t('edge.newTab')} title={t('edge.newTab')} onClick={add}><Add16Regular /></button>
      </div>,
    <div className="x10-edge">
      <form className="x10-edge-bar" onSubmit={event => { event.preventDefault(); if (draft !== null) visit(draft) }}>
        <button type="button" aria-label={t('window.back')} disabled={!tab.position}
          onClick={() => change(item => ({ ...item, position: item.position - 1 }))}><ArrowLeft20Regular /></button>
        <button type="button" aria-label={t('window.forward')} disabled={tab.position === tab.history.length - 1}
          onClick={() => change(item => ({ ...item, position: item.position + 1 }))}><ArrowRight20Regular /></button>
        <button type="button" aria-label={t('desktop.refresh')}
          onClick={() => change(item => ({ ...item, visit: item.visit + 1 }))}><ArrowClockwise20Regular /></button>
        <button type="button" aria-label={t('edge.home')} onClick={() => visit(NEW_TAB)}><Home20Regular /></button>
        <label>
          {address.startsWith('https:') ? <LockClosed16Regular /> : <Search20Regular />}
          <input value={draft ?? (address === NEW_TAB ? '' : query ?? address)} placeholder={t('edge.search')}
            aria-label={t('edge.address')} spellCheck={false} autoComplete="off"
            onFocus={event => event.target.select()} onBlur={() => setDraft(null)}
            onChange={event => setDraft(event.target.value)} />
          <button type="button" aria-label={t('edge.favorite')} aria-pressed={saved.includes(address)} disabled={address === NEW_TAB}
            onMouseDown={event => event.preventDefault()}
            onClick={() => setSaved(saved.includes(address) ? saved.filter(item => item !== address) : [...saved, address])}>
            {saved.includes(address) ? <Star20Filled /> : <Star20Regular />}</button>
        </label>
      </form>
      {saved.length > 0 && <div className="x10-edge-favorites">
        {saved.map(item => <button key={item} type="button" onClick={() => visit(item)}><Star20Filled />{title(item)}</button>)}
      </div>}
      <div className="x10-edge-page">{page()}</div>
    </div>,
  )
}
