import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AddCircle20Regular, ArrowClockwise16Regular, ArrowLeft16Regular, ArrowRight16Regular,
  ArrowSort20Regular, ArrowUp16Regular, ChevronRight12Regular, ClipboardPaste20Regular,
  Copy20Regular, Cut20Regular, Delete20Regular, Grid20Regular, Rename20Regular, Search16Regular,
  TextBulletListLtr20Regular,
} from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../core/desktop.store'
import type { ShellWindow, VirtualFile } from '../core/desktop.types'
import { shellAssets, shellIcon } from '../core/shell.assets'
import { filePath, fileTree, RECYCLE_BIN, systemFolders } from '../core/virtual-files'
import { TitleBar } from '../desktop/TitleBar'

const HOME = 'home'
const PC = 'pc'

export function ExplorerApp({ window: win }: { window: ShellWindow }) {
  const { t } = useTranslation('desktop')
  const language = useSystemStore(state => state.preferences.displayLanguage)
  const files = useDesktopStore(state => state.files)
  const { setFiles, open } = useDesktopStore.getState()
  const [history, setHistory] = useState<readonly string[]>([win.param ?? HOME])
  const [position, setPosition] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [reading, setReading] = useState<VirtualFile | null>(null)
  const [clipboard, setClipboard] = useState<{ id: string; cut: boolean } | null>(null)
  const [details, setDetails] = useState(false)
  const [descending, setDescending] = useState(false)
  const [query, setQuery] = useState('')

  const folder = history[position]
  const label = (item: VirtualFile) => item.nameKey ? t(item.nameKey) : item.name ?? ''
  const title = (id: string) => {
    if (id === HOME) return t('explorer.home')
    if (id === PC) return t('files.pc')
    if (id === RECYCLE_BIN) return t('files.recycle')
    const item = files.find(file => file.id === id)
    return item ? label(item) : t('files.pc')
  }
  const search = query.trim().toLocaleLowerCase()
  const writable = folder !== HOME && folder !== PC && folder !== RECYCLE_BIN
  const item = files.find(file => file.id === selected)
  const editable = !!item && !item.nameKey

  const visible = files
    .filter(file => search
      ? file.parent !== RECYCLE_BIN && label(file).toLocaleLowerCase().includes(search)
      : file.parent === folder)
    .toSorted((a, b) =>
      Number(b.kind === 'folder') - Number(a.kind === 'folder') ||
      label(a).localeCompare(label(b), language) * (descending ? -1 : 1))

  function clear() {
    setSelected(null)
    setRenaming(null)
    setQuery('')
  }

  function go(id: string) {
    setHistory([...history.slice(0, position + 1), id])
    setPosition(position + 1)
    clear()
  }

  function step(offset: number) {
    setPosition(position + offset)
    clear()
  }

  function up() {
    const parent = files.find(file => file.id === folder)?.parent
    go(parent ?? HOME)
  }

  function launch(file: VirtualFile) {
    if (file.kind === 'folder') go(file.id)
    else if (file.kind === 'welcome') open('get-started')
    else if (file.kind === 'image') open('edge', 'wcos://wallpaper')
    else setReading(file)
  }

  function uniqueName(name: string, parent: string) {
    const taken = new Set(files.filter(file => file.parent === parent).map(label))
    let candidate = name
    for (let index = 2; taken.has(candidate); index++) candidate = `${name} (${index})`
    return candidate
  }

  function createFolder() {
    const id = crypto.randomUUID()
    const name = uniqueName(t('explorer.newFolder'), folder)
    setFiles(current => [...current, { id, parent: folder, kind: 'folder', name, icon: 'folder', modifiedAt: Date.now() }])
    setSelected(id)
    setRenaming(id)
  }

  function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
    if (name) {
      setFiles(current => current.map(file =>
        file.id === renaming ? { ...file, name, modifiedAt: Date.now() } : file))
    }
    setRenaming(null)
  }

  function remove() {
    if (!item) return
    setFiles(current => {
      if (item.parent !== RECYCLE_BIN) {
        return current.map(file => file.id === item.id ? { ...file, parent: RECYCLE_BIN } : file)
      }
      const tree = fileTree(current, item.id)
      return current.filter(file => !tree.has(file.id))
    })
    setSelected(null)
  }

  function paste() {
    if (!clipboard) return
    const source = files.find(file => file.id === clipboard.id)
    if (!source || fileTree(files, source.id).has(folder)) return
    if (clipboard.cut) {
      setFiles(current => current.map(file => file.id === source.id ? { ...file, parent: folder } : file))
      setClipboard(null)
      return
    }
    // A copied folder keeps its contents under new identities.
    const tree = [...fileTree(files, source.id)]
    const ids = new Map(tree.map(id => [id, crypto.randomUUID() as string]))
    const name = uniqueName(label(source), folder)
    setFiles(current => [...current, ...current.filter(file => ids.has(file.id)).map(file => ({
      ...file,
      id: ids.get(file.id) ?? file.id,
      parent: file.id === source.id ? folder : ids.get(file.parent) ?? file.parent,
      ...(file.id === source.id ? { name, nameKey: undefined } : {}),
    }))])
  }

  const picture = (file: VirtualFile) => file.icon === 'wallpaper' ? shellAssets.wallpaperThumbnail : shellIcon(file.icon ?? 'file')

  const entry = (file: VirtualFile) => (
    <div key={file.id} role="button" tabIndex={0} className="x10-file" data-selected={selected === file.id}
      data-cut={clipboard?.cut && clipboard.id === file.id}
      onClick={event => { event.stopPropagation(); setSelected(file.id) }}
      onDoubleClick={() => { if (renaming !== file.id) launch(file) }}
      onKeyDown={event => {
        if (renaming === file.id) return
        if (event.key === 'Enter') launch(file)
        if (event.key === 'F2' && !file.nameKey) setRenaming(file.id)
      }}>
      <img src={picture(file)} alt="" draggable={false} />
      {renaming === file.id
        ? <form onSubmit={rename}><input name="name" autoFocus defaultValue={label(file)} aria-label={t('explorer.rename')}
            onFocus={event => event.target.select()} onBlur={event => event.target.form?.requestSubmit()} /></form>
        : <span>{label(file)}</span>}
      {details && <>
        <small>{new Date(file.modifiedAt).toLocaleDateString(language)}</small>
        <small>{t(`explorer.kinds.${file.kind}`)}</small>
      </>}
    </div>
  )

  const place = (id: string, icon: string, child = false) => (
    <button key={id} type="button" data-selected={folder === id} data-child={child} onClick={() => go(id)}>
      <img src={shellIcon(icon)} alt="" />{title(id)}
    </button>
  )

  const command = (key: string, icon: ReactNode, action: () => void, enabled: boolean) => (
    <button type="button" title={t(`explorer.${key}`)} aria-label={t(`explorer.${key}`)} disabled={!enabled} onClick={action}>{icon}</button>
  )

  return <>
    <TitleBar window={win}><img src={shellIcon('explorer')} alt="" /><span>{title(folder)}</span></TitleBar>
    <div className="x10-explorer">
      <div className="x10-commands">
        <button type="button" disabled={!writable} onClick={createFolder}><AddCircle20Regular />{t('explorer.new')}</button>
        <i />
        {command('cut', <Cut20Regular />, () => selected && setClipboard({ id: selected, cut: true }), editable)}
        {command('copy', <Copy20Regular />, () => selected && setClipboard({ id: selected, cut: false }), !!item)}
        {command('paste', <ClipboardPaste20Regular />, paste, writable && !!clipboard)}
        {command('rename', <Rename20Regular />, () => setRenaming(selected), editable)}
        {command('delete', <Delete20Regular />, remove, editable)}
        <i />
        <button type="button" onClick={() => setDescending(!descending)}><ArrowSort20Regular />{t('explorer.sort')}</button>
        <button type="button" onClick={() => setDetails(!details)}>
          {details ? <Grid20Regular /> : <TextBulletListLtr20Regular />}{t(details ? 'explorer.icons' : 'explorer.details')}</button>
      </div>
      <div className="x10-address">
        <button type="button" aria-label={t('window.back')} disabled={!position} onClick={() => step(-1)}><ArrowLeft16Regular /></button>
        <button type="button" aria-label={t('window.forward')} disabled={position === history.length - 1} onClick={() => step(1)}><ArrowRight16Regular /></button>
        <button type="button" aria-label={t('explorer.up')} disabled={folder === HOME} onClick={up}><ArrowUp16Regular /></button>
        <div className="x10-breadcrumb">
          <img src={shellIcon(folder === HOME ? 'explorer' : folder === RECYCLE_BIN ? 'recycle' : 'pc')} alt="" />
          {folder !== HOME && folder !== RECYCLE_BIN && <><ChevronRight12Regular /><button type="button" onClick={() => go(PC)}>{t('files.pc')}</button></>}
          {(folder === HOME || folder === RECYCLE_BIN) && <><ChevronRight12Regular /><span>{title(folder)}</span></>}
          {filePath(files, folder).map(part => <span key={part.id}><ChevronRight12Regular />
            <button type="button" onClick={() => go(part.id)}>{label(part)}</button></span>)}
          <button type="button" className="x10-refresh" aria-label={t('desktop.refresh')} onClick={clear}><ArrowClockwise16Regular /></button>
        </div>
        <label><input value={query} placeholder={t('explorer.search', { folder: title(folder) })}
          aria-label={t('explorer.search', { folder: title(folder) })} onChange={event => setQuery(event.target.value)} /><Search16Regular /></label>
      </div>
      <div className="x10-explorer-body">
        <nav>
          {place(HOME, 'explorer')}
          {systemFolders.map(id => place(id, id, true))}
          <hr />
          {place(PC, 'pc')}
          {place('c', 'os-drive', true)}
          {place(RECYCLE_BIN, 'recycle')}
        </nav>
        <div className="x10-files" data-details={details} onClick={() => setSelected(null)}>
          {folder === HOME && !search ? <>
            <h3>{t('explorer.quick')}</h3>
            <div className="x10-file-tiles">{systemFolders.map(id => {
              const file = files.find(candidate => candidate.id === id)
              return file && <button key={id} type="button" onClick={() => go(id)}>
                <img src={shellIcon(id)} alt="" /><span>{label(file)}<small>{t('files.pc')}</small></span></button>
            })}</div>
            <h3>{t('explorer.recent')}</h3>
            <div className="x10-file-list">{files.filter(file => file.kind !== 'folder' && file.parent !== RECYCLE_BIN).map(entry)}</div>
          </> : <>
            {folder === PC && !search && <>
              <h3>{t('explorer.drives')}</h3>
              <button type="button" className="x10-drive" onDoubleClick={() => go('c')}
                onKeyDown={event => { if (event.key === 'Enter') go('c') }}>
                <img src={shellIcon('os-drive')} alt="" />
                <span>{t('files.drive')}<progress max={476} value={64} /><small>{t('explorer.free', { free: 412, total: 476 })}</small></span>
              </button>
              <h3>{t('explorer.folders')}</h3>
            </>}
            {visible.filter(file => search || folder !== PC || file.id !== 'c').map(entry)}
            {!visible.length && <p className="x10-empty">{t(search ? 'explorer.noResults' : 'explorer.empty')}</p>}
          </>}
        </div>
      </div>
      <footer>{t('explorer.count', { count: visible.length })}{item && ` | ${label(item)}`}</footer>
      {reading && <div className="x10-reader" role="dialog" aria-label={label(reading)}>
        <article><h2>{label(reading)}</h2><p>{t('explorer.readme')}</p>
          <button type="button" autoFocus onClick={() => setReading(null)}>{t('window.close')}</button></article>
      </div>}
    </div>
  </>
}
