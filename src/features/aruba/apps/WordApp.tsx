import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Add48Regular, ArrowRedo20Regular, ArrowUndo20Regular, TextBold20Regular, TextBulletList20Regular, TextItalic20Regular,
  TextNumberListLtr20Regular, TextUnderline20Regular,
} from '@fluentui/react-icons'

import { useArubaStore } from '../core/aruba.store'
import type { DocumentOf } from '../core/aruba.types'
import { createDocument, useOpened } from '../core/aruba.documents'
import { Frame } from '../desktop/Frame'
import { DocumentHome, DocumentTitle, SaveButton } from './documents'

const commands = [
  ['undo', <ArrowUndo20Regular key="i" />], ['redo', <ArrowRedo20Regular key="i" />], ['bold', <TextBold20Regular key="i" />],
  ['italic', <TextItalic20Regular key="i" />], ['underline', <TextUnderline20Regular key="i" />],
  ['insertUnorderedList', <TextBulletList20Regular key="i" />], ['insertOrderedList', <TextNumberListLtr20Regular key="i" />],
] as const

function Editor({ document: file }: { document: DocumentOf<'word'> }) {
  const { t } = useTranslation('aruba')
  const page = useRef<HTMLDivElement>(null)
  const text = file.content.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim()

  // The page owns its content while it is open; only another copy replaces it.
  useEffect(() => { if (page.current && page.current.innerHTML !== file.content) page.current.innerHTML = file.content }, [file.content])

  /* Still the only way to format an editable page without a library. */
  const run = (command: string, value?: string) => { page.current?.focus(); document.execCommand(command, false, value) }

  return <div className="aruba-word">
    <div className="aruba-ribbon" role="toolbar" aria-label={t('word.format')} onMouseDown={event => { if (!(event.target instanceof HTMLSelectElement)) event.preventDefault() }}>
      <select aria-label={t('word.style')} value="" onChange={event => run('formatBlock', event.target.value)}>
        <option value="" disabled>{t('word.style')}</option>
        {(['h1', 'h2', 'p'] as const).map(tag => <option key={tag} value={tag}>{t(`word.styles.${tag}`)}</option>)}</select>
      {commands.map(([id, icon]) => <button key={id} type="button" aria-label={t(`word.${id}`)} title={t(`word.${id}`)} onClick={() => run(id)}>{icon}</button>)}
    </div>
    <div className="aruba-paper"><div ref={page} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={file.name}
      data-placeholder={t('word.placeholder')} data-empty={!text}
      onPaste={event => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData.getData('text/plain')) }}
      onDrop={event => event.preventDefault()}
      onInput={event => useArubaStore.getState().editDocument(file.id, { content: event.currentTarget.innerHTML })} /></div>
    <footer>{t('word.words', { count: text ? text.split(/\s+/).length : 0 })}</footer>
  </div>
}

export function WordApp() {
  const { t } = useTranslation('aruba')
  const file = useOpened('word')
  const minutes = `<h1>${t('word.minutes')}</h1><p>${t('meetings.daily')}</p><h2>${t('word.attendees')}</h2><ul><li>Aura Medina</li><li>Tomás Rey</li></ul><h2>${t('word.agreements')}</h2><ol><li>${t('word.agreement1')}</li><li>${t('word.agreement2')}</li></ol><h2>${t('word.nextSteps')}</h2><p><br></p>`
  return <Frame app="word" title={file && <DocumentTitle document={file} />} tools={file && <SaveButton document={file} />}>
    {file ? <Editor key={file.id} document={file} /> : <DocumentHome app="word" templates={[
      { id: 'blank', name: t('files.blank'), art: <Add48Regular />, onPick: () => createDocument('word', t('word.untitled'), '') },
      { id: 'minutes', name: t('word.minutes'), art: <span>{t('word.minutes')}</span>, onPick: () => createDocument('word', t('word.minutes'), minutes) },
    ]} />}
  </Frame>
}
