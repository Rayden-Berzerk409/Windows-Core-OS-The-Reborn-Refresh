import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowClockwise20Regular, ArrowDownload20Regular, ArrowLeft20Regular, ArrowRight20Regular, Delete16Regular, Dismiss16Regular, Home20Regular,
  LockClosed16Regular, Open16Regular, Pause16Regular, Play16Regular, ShieldError32Regular, UsbStick20Regular, WindowConsole20Regular,
} from '@fluentui/react-icons'

import { mshellNames } from '../../../core/mshell/mshell.policy'
import { useSystemStore } from '../../../core/state/system.store'
import { useShellNetwork } from '../../shell/core/shell.hooks'
import { images, packages, sites, type CatalogEntry } from '../core/catalog'
import { formatSize } from '../core/recovery.hooks'
import { driveSizes, usedOn, useRecoveryStore, type DriveId, type RecoveryFile } from '../core/recovery.store'
import { NetworkPicker } from '../env/NetworkPicker'

function resolve(value: string): string {
  const text = value.trim()
  if (!text) return sites.home
  if (/^(edge|https?):\/\//i.test(text)) return text
  if (/^[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(text)) return `https://${text}`
  return `${sites.catalog}Search.aspx?q=${encodeURIComponent(text)}`
}
const hostOf = (address: string) => { try { return new URL(address).host } catch { return address } }

/* The smallest Edge: HTTPS, downloads to a drive, and nothing else. */
export function EdgeTool() {
  const { t, i18n } = useTranslation(['recovery', 'desktop'])
  const locale = i18n.resolvedLanguage ?? 'en'
  const asked = useRecoveryStore(state => state.address)
  const [history, setHistory] = useState({ list: [asked], at: 0 })
  const [draft, setDraft] = useState<string | null>(null)
  const [saving, setSaving] = useState<CatalogEntry | null>(null)
  const [panel, setPanel] = useState(false)
  const [visit, setVisit] = useState(0)
  const [signedIn, setSignedIn] = useState(false)
  const { connection } = useShellNetwork()
  const { files, downloads } = useRecoveryStore()
  const { download, setDownload, cancelDownload, removeFile, open } = useRecoveryStore.getState()
  const { userAccount, mshellBackups, previousInstallation } = useSystemStore()
  const address = history.list[history.at]
  const online = !!connection?.internetAvailable

  // Another tool asks for a page.
  const [handled, setHandled] = useState(asked)
  if (asked !== handled) { setHandled(asked); setHistory({ list: [...history.list.slice(0, history.at + 1), asked], at: history.at + 1 }) }

  function go(value: string) {
    setHistory(({ list, at }) => ({ list: [...list.slice(0, at + 1), resolve(value)], at: at + 1 }))
    setDraft(null); setSaving(null)
  }
  const move = (step: number) => { setHistory(({ list, at }) => ({ list, at: at + step })); setDraft(null); setSaving(null) }
  const size = (megabytes: number) => formatSize(megabytes, locale)
  const usable = (file: RecoveryFile) => file.kind === 'iso' ? open('reinstall') : open('updates')

  const site = (title: string, body: string, content: ReactNode) => <article className="rc-site">
    <header><b>{hostOf(address)}</b><span>{t('edge.simulated')}</span></header><h1>{title}</h1><p>{body}</p>{content}</article>
  const list = (entries: readonly CatalogEntry[], group: string) => <ul className="rc-catalog">{entries.map(entry => <li key={entry.id}>
    <span><strong>{t(`edge.${group}.${entry.id}`)}</strong><small>{entry.name} · {size(entry.megabytes)}</small></span>
    <button type="button" data-primary onClick={() => { setSaving(entry); setPanel(false) }}>{t('edge.download')}</button></li>)}</ul>

  function page(): ReactNode {
    if (address !== sites.home && !online) return <div className="rc-site"><h1>{t('desktop:edge.offline')}</h1><p>{t('edge.offline')}</p><NetworkPicker /></div>
    if (/^http:/i.test(address)) return <div className="rc-site rc-blocked"><ShieldError32Regular /><h1>{t('edge.insecure')}</h1><p>{t('edge.insecureBody', { host: hostOf(address) })}</p>
      <button type="button" data-primary onClick={() => go(address.replace(/^http:/i, 'https:'))}>{t('edge.useHttps')}</button></div>
    if (address === sites.home) return <div className="rc-site"><h1>{t('edge.home')}</h1><p>{t('edge.homeBody')}</p>
      <div className="rc-links">{(['download', 'support', 'catalog', 'account'] as const).map(id =>
        <button key={id} type="button" onClick={() => go(sites[id])}><strong>{t(`edge.sites.${id}.title`)}</strong><small>{t(`edge.sites.${id}.body`)}</small></button>)}</div></div>
    if (address.startsWith(sites.download)) return site(t('edge.sites.download.title'), t('edge.downloadBody'), <>{list(images, 'images')}<p>{t('edge.next')}</p></>)
    if (address.startsWith(sites.catalog)) {
      const query = new URL(address).searchParams.get('q') ?? ''
      const found = packages.filter(entry => !query || `${entry.name} ${t(`edge.packages.${entry.id}`)}`.toLowerCase().includes(query.toLowerCase()))
      return site(t('edge.sites.catalog.title'), t('edge.catalogBody'), <>
        <form className="rc-search" onSubmit={event => { event.preventDefault(); go(`${sites.catalog}Search.aspx?q=${encodeURIComponent(String(new FormData(event.currentTarget).get('q') ?? ''))}`) }}>
          <input key={query} name="q" defaultValue={query} aria-label={t('edge.search')} placeholder={t('edge.search')} autoComplete="off" /><button type="submit">{t('edge.search')}</button></form>
        {found.length ? list(found, 'packages') : <p>{t('edge.nothing', { query })}</p>}</>)
    }
    if (address.startsWith('https://support.microsoft.com')) return site(t('edge.sites.support.title'), t('edge.supportBody'), <>
      {(['start', 'shell', 'image'] as const).map(id => <details key={id} open={id === 'start'}><summary>{t(`edge.articles.${id}.title`)}</summary><p>{t(`edge.articles.${id}.body`)}</p></details>)}
      <button type="button" data-primary onClick={() => go(sites.download)}>{t('edge.sites.download.title')}</button></>)
    if (address.startsWith('https://account.microsoft.com')) {
      const name = userAccount?.kind === 'microsoft' ? userAccount.displayName : previousInstallation ? previousInstallation.deviceName : null
      const backups = mshellBackups.length ? mshellBackups : previousInstallation?.shells ?? []
      return site(t('edge.sites.account.title'), t(signedIn && name ? 'edge.accountBody' : name ? 'edge.accountAsk' : 'edge.accountNone'), name && (signedIn
        ? <><h2>{t('edge.backups')}</h2>{backups.length ? <ul className="rc-catalog">{backups.map(id => <li key={id}><span><strong>{mshellNames[id]}</strong><small>OneDrive · Windows Core OS</small></span></li>)}</ul>
          : <p>{t('edge.backupsNone')}</p>}<p>{t('edge.backupsBody')}</p></>
        : <button type="button" data-primary onClick={() => setSignedIn(true)}>{t('edge.signIn', { name })}</button>))
    }
    if (/^https:\/\/([a-z-]+\.)?(m\.)?wikipedia\.org(\/|$)/i.test(address)) return <iframe key={`${address}${visit}`} src={address} title="Wikipedia"
      sandbox="allow-scripts allow-same-origin allow-forms" referrerPolicy="no-referrer" />
    return <div className="rc-site"><h1>{hostOf(address)}</h1><p>{t('desktop:edge.externalBody')}</p>
      {/^https:/i.test(address) && <a href={address} target="_blank" rel="noopener noreferrer"><Open16Regular />{t('desktop:edge.external')}</a>}</div>
  }

  return <div className="rc-edge">
    <form className="rc-edge-bar" onSubmit={event => { event.preventDefault(); if (draft !== null) go(draft) }}>
      <button type="button" aria-label={t('back')} disabled={!history.at} onClick={() => move(-1)}><ArrowLeft20Regular /></button>
      <button type="button" aria-label={t('edge.forward')} disabled={history.at === history.list.length - 1} onClick={() => move(1)}><ArrowRight20Regular /></button>
      <button type="button" aria-label={t('refresh')} onClick={() => setVisit(visit + 1)}><ArrowClockwise20Regular /></button>
      <button type="button" aria-label={t('edge.home')} onClick={() => go(sites.home)}><Home20Regular /></button>
      <label>{address.startsWith('https:') ? <LockClosed16Regular /> : <WindowConsole20Regular />}
        <input value={draft ?? (address === sites.home ? '' : address)} placeholder={t('edge.address')} aria-label={t('edge.address')} spellCheck={false} autoComplete="off"
          onFocus={event => event.target.select()} onBlur={() => setDraft(null)} onChange={event => setDraft(event.target.value)} /></label>
      <button type="button" aria-label={t('edge.downloads')} title={t('edge.downloads')} aria-expanded={panel} onClick={() => { setPanel(!panel); setSaving(null) }}>
        <ArrowDownload20Regular />{downloads.length > 0 && <em>{downloads.length}</em>}</button>
    </form>
    <div className="rc-edge-page" key={visit}>{page()}</div>

    {saving && <div className="rc-edge-panel" role="dialog" aria-label={t('edge.saveTo')}>
      <h3>{t('edge.saveTo')}<button type="button" aria-label={t('close')} onClick={() => setSaving(null)}><Dismiss16Regular /></button></h3>
      <p>{saving.name} · {size(saving.megabytes)}</p>
      {(['E', 'X'] as const satisfies readonly DriveId[]).map(drive => {
        const free = driveSizes[drive] - usedOn(drive, files, downloads)
        const taken = [...files, ...downloads].some(file => file.name === saving.name && file.drive === drive)
        return <button key={drive} type="button" className="rc-drive" disabled={taken || free < saving.megabytes}
          onClick={() => { download(saving, drive); setSaving(null); setPanel(true) }}><UsbStick20Regular />
          <span><strong>{t(`drives.${drive}`)}</strong><small>{taken ? t('edge.taken') : free < saving.megabytes ? t('edge.full', { free: size(free) }) : t('drives.free', { free: size(free) })}</small></span></button>
      })}</div>}

    {panel && <div className="rc-edge-panel" role="dialog" aria-label={t('edge.downloads')}>
      <h3>{t('edge.downloads')}<button type="button" aria-label={t('close')} onClick={() => setPanel(false)}><Dismiss16Regular /></button></h3>
      {!downloads.length && !files.some(file => file.kind !== 'folder') && <p>{t('edge.empty')}</p>}
      {downloads.map(item => <div key={item.id} className="rc-download"><span><strong>{item.name}</strong><progress value={item.received / item.megabytes} />
        <small>{t(item.paused || !online ? 'edge.paused' : 'edge.progress', { done: size(item.received), total: size(item.megabytes), drive: `${item.drive}:` })}</small></span>
        <button type="button" aria-label={t(item.paused ? 'edge.resume' : 'edge.pause')} onClick={() => setDownload(item.id, !item.paused)}>{item.paused ? <Play16Regular /> : <Pause16Regular />}</button>
        <button type="button" aria-label={t('cancel')} onClick={() => cancelDownload(item.id)}><Dismiss16Regular /></button></div>)}
      {files.filter(file => file.kind !== 'folder').map(file => <div key={file.id} className="rc-download"><span><strong>{file.name}</strong><small>{file.drive}: · {size(file.megabytes)}</small></span>
        <button type="button" data-primary onClick={() => usable(file)}>{t(file.kind === 'iso' ? 'edge.load' : 'edge.use')}</button>
        <button type="button" aria-label={t('delete')} onClick={() => removeFile(file.id)}><Delete16Regular /></button></div>)}
    </div>}
  </div>
}
