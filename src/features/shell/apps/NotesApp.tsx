import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Add20Regular, Delete16Regular, MoreHorizontal16Regular, Search16Regular, TextBold16Regular,
  TextBulletListLtr16Regular, TextItalic16Regular, TextStrikethrough16Regular, TextUnderline16Regular,
} from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../core/desktop.store'
import { noteColors, type ShellWindow } from '../core/desktop.types'
import { TitleBar } from '../desktop/TitleBar'

const formats = [
  ['bold', TextBold16Regular],
  ['italic', TextItalic16Regular],
  ['underline', TextUnderline16Regular],
  ['strikeThrough', TextStrikethrough16Regular],
  ['insertUnorderedList', TextBulletListLtr16Regular],
] as const

/* List of every note, as in Windows 11. */
export function NotesApp({ window: win }: { window: ShellWindow }) {
  const { t } = useTranslation('desktop')
  const region = useSystemStore(state => state.preferences.regionalFormat)
  const notes = useDesktopStore(state => state.notes)
  const { createNote, deleteNote, open } = useDesktopStore.getState()
  const [query, setQuery] = useState('')
  const search = query.trim().toLocaleLowerCase()
  const visible = notes.filter(note => note.text.toLocaleLowerCase().includes(search))

  return <>
    <TitleBar window={win}>
      <button type="button" className="x10-notes-add" aria-label={t('notes.new')} title={t('notes.new')} onClick={createNote}><Add20Regular /></button>
    </TitleBar>
    <div className="x10-notes">
      <h1>{t('apps.notes')}</h1>
      <label><input value={query} placeholder={t('notes.search')} aria-label={t('notes.search')}
        onChange={event => setQuery(event.target.value)} /><Search16Regular /></label>
      <div className="x10-notes-list">
        {visible.map(note => (
          <article key={note.id} data-color={note.color}>
            <button type="button" onClick={() => open('note', note.id)}>
              <time>{new Date(note.updatedAt).toLocaleTimeString(region, { hour: 'numeric', minute: '2-digit' })}</time>
              <p>{note.text || t('notes.placeholder')}</p>
            </button>
            <button type="button" className="x10-notes-delete" aria-label={t('notes.delete')} onClick={() => deleteNote(note.id)}><Delete16Regular /></button>
          </article>
        ))}
        {!visible.length && <div className="x10-notes-empty">
          <p>{t(search ? 'explorer.noResults' : 'notes.empty')}</p>
          {!search && <button type="button" onClick={createNote}>{t('notes.new')}</button>}
        </div>}
      </div>
    </div>
  </>
}

export function NoteWindow({ window: win }: { window: ShellWindow }) {
  const { t } = useTranslation('desktop')
  const note = useDesktopStore(state => state.notes.find(item => item.id === win.param))
  const { createNote, deleteNote, editNote, open } = useDesktopStore.getState()
  const editor = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState(false)
  const id = win.param ?? ''

  // The editor owns its content; React only fills it when it opens.
  useEffect(() => {
    const element = editor.current
    if (!element) return
    element.innerHTML = useDesktopStore.getState().notes.find(item => item.id === id)?.html ?? ''
    element.focus()
  }, [id])

  function save() {
    const element = editor.current
    if (element) editNote(id, { html: element.innerHTML, text: element.innerText.trim() })
  }

  function format(command: string) {
    editor.current?.focus()
    document.execCommand(command)
    save()
  }

  return <div className="x10-note" data-color={note?.color ?? 'yellow'}>
    <TitleBar window={win} compact>
      <button type="button" aria-label={t('notes.new')} title={t('notes.new')} onClick={createNote}><Add20Regular /></button>
      <button type="button" className="x10-note-more" aria-label={t('notes.menu')} title={t('notes.menu')} aria-expanded={menu}
        onClick={() => setMenu(!menu)}><MoreHorizontal16Regular /></button>
    </TitleBar>
    {menu && <div className="x10-note-menu">
      <div>{noteColors.map(color => <button key={color} type="button" data-color={color} aria-label={t(`notes.colors.${color}`)}
        aria-pressed={note?.color === color} onClick={() => { editNote(id, { color }); setMenu(false) }} />)}</div>
      <button type="button" onClick={() => { setMenu(false); open('notes') }}><TextBulletListLtr16Regular />{t('notes.list')}</button>
      <button type="button" onClick={() => deleteNote(id)}><Delete16Regular />{t('notes.delete')}</button>
    </div>}
    <div ref={editor} className="x10-note-text" contentEditable suppressContentEditableWarning role="textbox"
      aria-multiline="true" aria-label={t('apps.note')} data-placeholder={t('notes.placeholder')} data-empty={!note?.text}
      onInput={save} onPaste={event => {
        event.preventDefault()
        document.execCommand('insertText', false, event.clipboardData.getData('text/plain'))
      }} />
    <footer>{formats.map(([command, Icon]) => <button key={command} type="button" aria-label={t(`notes.formats.${command}`)}
      title={t(`notes.formats.${command}`)} onMouseDown={event => event.preventDefault()} onClick={() => format(command)}><Icon /></button>)}</footer>
  </div>
}
