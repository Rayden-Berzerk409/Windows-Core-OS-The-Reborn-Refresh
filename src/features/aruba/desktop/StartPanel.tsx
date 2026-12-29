import { useTranslation } from 'react-i18next'
import {
  Apps24Regular, AppsListDetail24Regular, CheckmarkCircle24Regular, ChevronRight20Regular, Cloud20Regular,
} from '@fluentui/react-icons'

import defaultPicture from '../../../assets/oobe/default-account-picture.svg'
import { useSystemStore } from '../../../core/state/system.store'
import { arubaIcon } from '../core/aruba.assets'
import { useDocuments } from '../core/aruba.documents'
import { useAgenda, useFormat } from '../core/aruba.hooks'
import { isUnsaved, useArubaStore, type StartPage } from '../core/aruba.store'
import { arubaAppIds, type ArubaAppId, type ArubaDocument } from '../core/aruba.types'

export function DocumentRow({ document: item, onOpen }: { document: ArubaDocument; onOpen: () => void }) {
  const { t } = useTranslation('aruba')
  const format = useFormat()
  return <button type="button" className="aruba-row" onClick={onOpen}>
    <img src={arubaIcon(item.app)} alt="" />
    <span><strong>{item.name}</strong>{t(isUnsaved(item) ? 'files.session' : 'files.cloud')} · {format.ago(item.updatedAt)}</span>
    {!isUnsaved(item) && <Cloud20Regular />}
  </button>
}

function Tile({ app, onOpen }: { app: ArubaAppId; onOpen: (app: ArubaAppId) => void }) {
  const { t } = useTranslation('aruba')
  return <button type="button" className="aruba-tile" onClick={() => onOpen(app)}>
    <img src={arubaIcon(app)} alt="" draggable={false} /><span>{t(`apps.${app}`)}</span></button>
}

/* Start of Windows 10 Team, centred and large enough for a finger. */
export function StartPanel({ page, half = false }: { page: StartPage; half?: boolean }) {
  const { t } = useTranslation('aruba')
  const language = useSystemStore(state => state.preferences.displayLanguage)
  const account = useSystemStore(state => state.userAccount)
  const picture = useSystemStore(state => state.preferences.accountPicture)
  const { meetings } = useAgenda()
  const format = useFormat()
  const documents = useDocuments()
  const { open, openDocument, update } = useArubaStore.getState()
  const [next] = meetings
  const start = (app: ArubaAppId) => open(app)
  const apps = arubaAppIds.map(id => ({ id, name: t(`apps.${id}`) }))
    .toSorted((a, b) => a.name.localeCompare(b.name, language))

  if (half) return <div className="aruba-half">
    <h2>{t('window.choose')}</h2>
    <div className="aruba-tiles">{arubaAppIds.filter(id => id !== useArubaStore.getState().left)
      .map(id => <Tile key={id} app={id} onOpen={start} />)}</div>
    <button type="button" className="aruba-link" onClick={() => update({ picking: false })}>{t('window.cancelSplit')}</button>
  </div>

  const entries = [['home', <Apps24Regular key="i" />], ['all', <AppsListDetail24Regular key="i" />],
    ['mine', <img key="i" src={picture ?? defaultPicture} alt="" />]] as const

  return (
    <section className="aruba-start" role="dialog" aria-label={t('start.label')} onClick={event => event.stopPropagation()}>
      <nav>
        {entries.map(([id, icon]) => <button key={id} type="button" data-selected={page === id} onClick={() => update({ start: id })}>{icon}{t(`start.${id}`)}</button>)}
        <button type="button" onClick={() => update({ start: null, ending: 10 })}><CheckmarkCircle24Regular />{t('end.action')}</button>
      </nav>

      {page === 'home' && <div className="aruba-tiles">
        <button type="button" className="aruba-tile" data-size="wide" onClick={() => open('teams')}>
          <small>{t('start.next')}</small><strong>{t(`meetings.${next.id}`)}</strong><span>{format.range(next.from, next.to)} · {next.host}</span></button>
        {(['teams', 'whiteboard', 'connect'] as const).map(id => <Tile key={id} app={id} onOpen={start} />)}
        <Tile app="edge" onOpen={start} />
        <div className="aruba-tile" data-size="recent"><small>{t('start.recent')}</small>
          {documents.slice(0, 2).map(item => <DocumentRow key={item.id} document={item} onOpen={() => openDocument(item)} />)}
          {!documents.length && <span>{t('start.nothing')}</span>}</div>
        <Tile app="settings" onOpen={start} />
        {(['powerpoint', 'word', 'excel', 'powerbi', 'store'] as const).map(id => <Tile key={id} app={id} onOpen={start} />)}
      </div>}

      {page === 'all' && <div className="aruba-all">
        {apps.map((app, index) => {
          const letter = app.name[0].toLocaleUpperCase(language)
          return <div key={app.id}>
            {(!index || apps[index - 1].name[0].toLocaleUpperCase(language) !== letter) && <h2>{letter}</h2>}
            <button type="button" className="aruba-row" onClick={() => open(app.id)}><img src={arubaIcon(app.id)} alt="" /><strong>{app.name}</strong></button>
          </div>
        })}
      </div>}

      {page === 'mine' && <div className="aruba-mine">
        <header><img src={picture ?? defaultPicture} alt="" /><div><h2>{account?.displayName}</h2>
          <p>{account?.kind === 'local' ? t('signin.local') : account?.email}</p></div></header>
        <h3>{t('mine.meetings')}</h3>
        {meetings.map(meeting => <button key={meeting.id} type="button" className="aruba-row" onClick={() => open('teams')}>
          <i /><span><strong>{t(`meetings.${meeting.id}`)}</strong>{format.range(meeting.from, meeting.to)}</span><ChevronRight20Regular /></button>)}
        <h3>{t('mine.files')}</h3>
        {documents.map(item => <DocumentRow key={item.id} document={item} onOpen={() => openDocument(item)} />)}
        {!documents.length && <p>{t(account?.kind === 'local' ? 'mine.emptyLocal' : 'mine.empty')}</p>}
      </div>}
    </section>
  )
}
