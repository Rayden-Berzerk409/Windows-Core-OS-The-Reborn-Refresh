import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Add20Regular, ArrowSync20Regular, ArrowUndo16Regular, ArrowUpload20Regular, Branch20Regular, ChevronDown16Regular,
  Code20Regular, DocumentText16Regular, FolderOpen20Regular, History20Regular,
} from '@fluentui/react-icons'

import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'
import { changesOf, committed, diff, headOf, type Commit } from '../core/github'
import { useKioskDates } from '../core/kiosk.hooks'
import { useKioskStore } from '../core/kiosk.store'

type Tab = 'changes' | 'history' | 'code'
const signs = { added: '+', removed: '−', modified: '•' } as const

function Diff({ before, after }: { before: string; after: string }) {
  return <div className="ki-diff" role="table">{diff(before, after).map((line, index) => <div key={index} role="row" data-kind={line.kind}>
    <span>{line.before}</span><span>{line.after}</span><b>{line.kind === 'added' ? '+' : line.kind === 'removed' ? '−' : ' '}</b><code>{line.text}</code></div>)}</div>
}

/* A desktop client of GitHub over virtual repositories. */
export function GitHubApp() {
  const { t } = useTranslation('kiosk')
  const repositories = useKioskStore(state => state.repositories)
  const { changeRepository, commit, push } = useKioskStore.getState()
  const online = useVirtualNetworkStore(state => state.connection !== null)
  const author = useSystemStore(state => state.userAccount?.displayName ?? 'administrator')
  const { moment } = useKioskDates()
  const [current, setCurrent] = useState(repositories[0].id)
  const [tab, setTab] = useState<Tab>('changes')
  const [menu, setMenu] = useState<'repository' | 'branch' | null>(null)
  const [path, setPath] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [left, setLeft] = useState<readonly string[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [branch, setBranch] = useState('')
  const [busy, setBusy] = useState<'push' | 'fetch' | null>(null)
  const [fetched, setFetched] = useState(false)

  const repository = repositories.find(item => item.id === current) ?? repositories[0]
  const head = headOf(repository)
  const base = committed(repository)
  const changes = changesOf(base, repository.files)
  const included = changes.filter(item => !left.includes(item.path))
  const ahead = head.commits.filter(item => !item.pushed).length
  const file = tab === 'code' ? (path && path in repository.files ? path : Object.keys(repository.files).find(name => name.endsWith('.cs')) ?? Object.keys(repository.files)[0])
    : changes.find(item => item.path === path)?.path ?? changes[0]?.path
  const chosen: Commit = head.commits.find(item => item.id === picked) ?? head.commits[0]
  const parent = head.commits[head.commits.indexOf(chosen) + 1]?.files ?? {}
  const validBranch = /^[\w./-]{1,40}$/.test(branch) && !repository.branches.some(item => item.name === branch)

  function go(id: string) { setCurrent(id); setMenu(null); setPath(null); setPicked(null); setLeft([]); setTitle(''); setBody('') }
  function edit(name: string, text: string) { changeRepository(repository.id, item => ({ ...item, files: { ...item.files, [name]: text } })) }
  function discard(name: string) {
    changeRepository(repository.id, item => {
      const files = { ...item.files }
      if (name in base) files[name] = base[name]
      else delete files[name]
      return { ...item, files }
    })
  }
  function change(name: string) {
    // Changes that were not committed travel to the other branch, if it has the same files.
    changeRepository(repository.id, item => {
      const target = item.branches.find(option => option.name === name)
      return target ? { ...item, branch: name, files: changes.length ? item.files : target.commits[0].files } : item
    })
    setMenu(null)
    setPicked(null)
  }
  function create() {
    if (!validBranch) return
    changeRepository(repository.id, item => ({ ...item, branch, branches: [...item.branches, { name: branch, commits: head.commits, published: false }] }))
    setBranch('')
    setMenu(null)
  }
  function save() {
    if (!title.trim() || !included.length) return
    commit(repository.id, title.trim(), body.trim(), included.map(item => item.path), author)
    setTitle('')
    setBody('')
    setLeft([])
  }
  function sync() {
    const kind = ahead || !head.published ? 'push' : 'fetch'
    const id = repository.id
    setBusy(kind)
    window.setTimeout(() => {
      if (kind === 'push') push(id)
      else setFetched(true)
      setBusy(null)
    }, 1500)
  }
  const syncLabel = busy ? t(`github.${busy}ing`) : !head.published ? t('github.publish') : ahead ? t('github.push', { count: ahead }) : t('github.fetch')

  return <div className="ki-github">
    <header>
      <div><button type="button" aria-expanded={menu === 'repository'} onClick={() => setMenu(menu === 'repository' ? null : 'repository')}><FolderOpen20Regular /><span><small>{t('github.repository')}</small>{repository.id}</span><ChevronDown16Regular /></button>
        {menu === 'repository' && <div className="ki-menu">{repositories.map(item => <button key={item.id} type="button" aria-pressed={item.id === repository.id} onClick={() => go(item.id)}>{item.id}</button>)}</div>}</div>
      <div><button type="button" aria-expanded={menu === 'branch'} onClick={() => setMenu(menu === 'branch' ? null : 'branch')}><Branch20Regular /><span><small>{t('github.branch')}</small>{repository.branch}</span><ChevronDown16Regular /></button>
        {menu === 'branch' && <div className="ki-menu">{repository.branches.map(item => <button key={item.name} type="button" aria-pressed={item.name === repository.branch} onClick={() => change(item.name)}>{item.name}</button>)}
          <form onSubmit={event => { event.preventDefault(); create() }}><input value={branch} placeholder={t('github.newBranch')} aria-label={t('github.newBranch')} spellCheck={false} autoComplete="off" onChange={event => setBranch(event.target.value.replace(/\s/g, '-'))} />
            <button type="submit" aria-label={t('github.create')} disabled={!validBranch}><Add20Regular /></button></form></div>}</div>
      <button type="button" disabled={!online || !!busy} onClick={sync} data-busy={!!busy}>{busy === 'fetch' || (!ahead && head.published) ? <ArrowSync20Regular /> : <ArrowUpload20Regular />}
        <span><small>{online ? t(fetched ? 'github.upToDate' : 'github.origin') : t('device.offline')}</small>{syncLabel}</span></button>
    </header>
    <aside>
      <div role="tablist">{([['changes', DocumentText16Regular], ['history', History20Regular], ['code', Code20Regular]] as const).map(([id, Icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setPath(null) }}>
        <Icon />{t(`github.${id}`)}{id === 'changes' && changes.length > 0 && <em>{changes.length}</em>}</button>)}</div>
      {tab === 'changes' && <>
        <ul>{changes.map(item => <li key={item.path} data-selected={item.path === file}>
          <input type="checkbox" checked={!left.includes(item.path)} aria-label={t('github.include', { file: item.path })} onChange={event => setLeft(event.target.checked ? left.filter(name => name !== item.path) : [...left, item.path])} />
          <button type="button" onClick={() => setPath(item.path)}>{item.path}</button>
          <button type="button" title={t('github.discard')} aria-label={t('github.discard')} onClick={() => discard(item.path)}><ArrowUndo16Regular /></button><b data-kind={item.kind}>{signs[item.kind]}</b></li>)}</ul>
        <form onSubmit={event => { event.preventDefault(); save() }}>
          <input value={title} maxLength={72} placeholder={t('github.summary')} aria-label={t('github.summary')} onChange={event => setTitle(event.target.value)} />
          <textarea value={body} rows={3} maxLength={400} placeholder={t('github.description')} aria-label={t('github.description')} onChange={event => setBody(event.target.value)} />
          <button type="submit" className="ki-button" data-primary disabled={!title.trim() || !included.length}>{t('github.commit', { branch: repository.branch })}</button></form></>}
      {tab === 'history' && <ul>{head.commits.map(item => <li key={item.id} data-selected={item.id === chosen.id}><button type="button" onClick={() => setPicked(item.id)}>{item.title}<small>{item.author} · {moment(item.at)}{item.pushed ? '' : ` · ${t('github.local')}`}</small></button></li>)}</ul>}
      {tab === 'code' && <ul>{Object.keys(repository.files).map(name => <li key={name} data-selected={name === file}><button type="button" onClick={() => setPath(name)}>{name}</button></li>)}</ul>}
    </aside>
    <section>
      {tab === 'changes' && (file ? <><h2>{file}</h2><Diff before={base[file] ?? ''} after={repository.files[file] ?? ''} /></>
        : <div className="ki-empty"><h1>{t('github.clean')}</h1><p>{t('github.cleanBody')}</p><button type="button" className="ki-button" onClick={() => setTab('code')}>{t('github.edit')}</button></div>)}
      {tab === 'history' && <><h2>{chosen.title}</h2><p>{chosen.author} · {moment(chosen.at)} · <code>{chosen.id}</code></p>{chosen.body && <p>{chosen.body}</p>}
        {changesOf(parent, chosen.files).map(item => <article key={item.path}><h3>{item.path}</h3><Diff before={parent[item.path] ?? ''} after={chosen.files[item.path] ?? ''} /></article>)}</>}
      {tab === 'code' && file && <><h2>{file}</h2>{repository.id === 'blinky' && <p>{t('github.blinky')}</p>}
        <textarea className="ki-code" value={repository.files[file]} aria-label={file} spellCheck={false} onChange={event => edit(file, event.target.value)} /></>}
    </section>
  </div>
}
