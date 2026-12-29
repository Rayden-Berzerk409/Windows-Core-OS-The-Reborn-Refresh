import { useTranslation } from 'react-i18next'
import { ArrowLeft20Regular, CloudArrowUp20Regular, CloudCheckmark20Regular, CloudOff20Regular } from '@fluentui/react-icons'
import type { ReactNode } from 'react'

import { useDocuments } from '../core/aruba.documents'
import { useCloud } from '../core/aruba.hooks'
import { isUnsaved, useArubaStore } from '../core/aruba.store'
import type { ArubaDocument, DocumentAppId } from '../core/aruba.types'
import { DocumentRow } from '../desktop/StartPanel'

/* Name of the document and its copy in OneDrive, in the header of the app. */
export function DocumentTitle({ document: item }: { document: ArubaDocument }) {
  const { t } = useTranslation('aruba')
  const { leaveDocument, editDocument } = useArubaStore.getState()
  return <>
    <button type="button" className="aruba-frame-back" aria-label={t('files.all')} title={t('files.all')} onClick={() => leaveDocument(item.app)}><ArrowLeft20Regular /></button>
    <input value={item.name} aria-label={t('files.name')} spellCheck={false} maxLength={60} onChange={event => editDocument(item.id, { name: event.target.value })} />
  </>
}

export function SaveButton({ document: item }: { document: ArubaDocument }) {
  const { t } = useTranslation('aruba')
  const { local, available } = useCloud()
  if (!available) return <span className="aruba-frame-note" title={t(local ? 'files.localBody' : 'files.offlineBody')}><CloudOff20Regular />{t('files.session')}</span>
  return isUnsaved(item)
    ? <button type="button" className="aruba-frame-save" onClick={() => useArubaStore.getState().save([item.id])}><CloudArrowUp20Regular />{t('files.save')}</button>
    : <span className="aruba-frame-note"><CloudCheckmark20Regular />{t('files.cloud')}</span>
}

export interface Template { readonly id: string; readonly name: string; readonly art: ReactNode; readonly onPick: () => void }

/* First page of Office: templates and what can be opened again. */
export function DocumentHome({ app, templates }: { app: DocumentAppId; templates: readonly Template[] }) {
  const { t } = useTranslation('aruba')
  const documents = useDocuments().filter(item => item.app === app)
  const { local } = useCloud()
  return <div className="aruba-home">
    <h1>{t(`apps.${app}`)}</h1>
    <h2>{t('files.new')}</h2>
    <div className="aruba-templates">{templates.map(item => <button key={item.id} type="button" aria-label={item.name} onClick={item.onPick}><i data-app={app} aria-hidden="true">{item.art}</i>{item.name}</button>)}</div>
    <h2>{t('start.recent')}</h2>
    {documents.map(item => <DocumentRow key={item.id} document={item} onOpen={() => useArubaStore.getState().openDocument(item)} />)}
    {!documents.length && <p>{t('start.nothing')}</p>}
    <p className="aruba-home-note">{t(local ? 'files.localBody' : 'files.note')}</p>
  </div>
}
