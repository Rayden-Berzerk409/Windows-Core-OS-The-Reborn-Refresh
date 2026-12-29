import { useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Add48Regular } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { useArubaStore } from '../core/aruba.store'
import type { DocumentOf } from '../core/aruba.types'
import { createDocument, useOpened } from '../core/aruba.documents'
import { Frame } from '../desktop/Frame'
import { DocumentHome, DocumentTitle, SaveButton } from './documents'
import { columnName, display } from './formulas'

const COLUMNS = 14
const ROWS = 60
const moves: Readonly<Record<string, readonly [number, number]>> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }

function Sheet({ document: file }: { document: DocumentOf<'excel'> }) {
  const { t } = useTranslation('aruba')
  const locale = useSystemStore(state => state.preferences.regionalFormat)
  const table = useRef<HTMLDivElement>(null)
  const [[column, row], setCell] = useState<readonly [number, number]>([0, 0])
  const [draft, setDraft] = useState<string | null>(null)
  const [inBar, setInBar] = useState(false)
  const discard = useRef(false)
  const cells = file.content
  const current = columnName(column) + (row + 1)

  function select(nextColumn: number, nextRow: number) {
    if (draft !== null) write(draft)
    const next = [Math.min(COLUMNS - 1, Math.max(0, nextColumn)), Math.min(ROWS - 1, Math.max(0, nextRow))] as const
    setCell(next)
    setDraft(null)
    table.current?.querySelector(`[data-cell="${columnName(next[0]) + (next[1] + 1)}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function write(value: string) {
    if (value === (cells[current] ?? '')) return
    const rest = Object.fromEntries(Object.entries(cells).filter(([id]) => id !== current))
    useArubaStore.getState().editDocument(file.id, { content: value ? { ...rest, [current]: value } : rest })
  }
  function key(event: KeyboardEvent) {
    const editing = draft !== null
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      const step = event.shiftKey ? -1 : 1
      if (event.key === 'Tab') select(column + step, row); else select(column, row + step)
      table.current?.focus()
    } else if (event.key === 'Escape' && editing) { event.stopPropagation(); discard.current = true; setDraft(null); table.current?.focus(); discard.current = false }
    else if (event.target !== table.current || editing) return
    else if (moves[event.key]) { event.preventDefault(); select(column + moves[event.key][0], row + moves[event.key][1]) }
    else if (event.key === 'Delete' || event.key === 'Backspace') write('')
    else if (event.key === 'F2') setDraft(cells[current] ?? '')
    else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) { event.preventDefault(); setDraft(event.key) }
  }
  function leave() {
    if (draft !== null && !discard.current) write(draft)
    setDraft(null)
  }
  // Writing goes on at the end of what is already there.
  const editor = (element: HTMLInputElement | null) => {
    if (element && document.activeElement !== element) { element.focus(); element.setSelectionRange(element.value.length, element.value.length) }
  }

  return <div className="aruba-excel" onKeyDown={key}>
    <div className="aruba-formula"><output>{current}</output><i>fx</i>
      <input value={draft ?? cells[current] ?? ''} aria-label={t('excel.formula')} spellCheck={false} placeholder={t('excel.hint')}
        onChange={event => setDraft(event.target.value)} onFocus={() => setInBar(true)} onBlur={() => { leave(); setInBar(false) }} /></div>
    <div ref={table} className="aruba-sheet" tabIndex={0} role="grid" aria-label={file.name}>
      <table><thead><tr><th />{Array.from({ length: COLUMNS }, (_, c) => <th key={c} data-on={c === column}>{columnName(c)}</th>)}</tr></thead>
        <tbody>{Array.from({ length: ROWS }, (_, r) => <tr key={r}><th data-on={r === row}>{r + 1}</th>
          {Array.from({ length: COLUMNS }, (_, c) => {
            const id = columnName(c) + (r + 1)
            const shown = cells[id] ? display(cells, id, locale) : null
            const on = c === column && r === row
            return <td key={c} data-cell={id} data-on={on} data-kind={shown?.kind} role="gridcell" aria-selected={on}
              onClick={() => { if (!on) { select(c, r); table.current?.focus() } }} onDoubleClick={() => setDraft(cells[id] ?? '')}>
              {on && draft !== null && !inBar
                ? <input ref={editor} value={draft} aria-label={id} spellCheck={false} onChange={event => setDraft(event.target.value)}
                  onBlur={leave} /> : shown?.text}</td>
          })}</tr>)}</tbody></table>
    </div>
  </div>
}

export function ExcelApp() {
  const { t } = useTranslation('aruba')
  const file = useOpened('excel')
  function budget() {
    const rows = (['venue', 'catering', 'material', 'transport'] as const).map((id, index) =>
      [t(`excel.rows.${id}`), [1200, 860, 340, 410][index], [1150, 905, 298, 460][index]] as const)
    const cells: Record<string, string> = { A1: t('excel.concept'), B1: t('excel.planned'), C1: t('excel.real'), D1: t('excel.difference') }
    rows.forEach(([name, planned, real], index) => {
      const r = index + 2
      Object.assign(cells, { [`A${r}`]: name, [`B${r}`]: String(planned), [`C${r}`]: String(real), [`D${r}`]: `=B${r}-C${r}` })
    })
    createDocument('excel', t('excel.budget'), { ...cells, A7: t('excel.total'), B7: '=SUM(B2:B5)', C7: '=SUM(C2:C5)', D7: '=B7-C7' })
  }
  return <Frame app="excel" title={file && <DocumentTitle document={file} />} tools={file && <SaveButton document={file} />}>
    {file ? <Sheet key={file.id} document={file} /> : <DocumentHome app="excel" templates={[
      { id: 'blank', name: t('files.blank'), art: <Add48Regular />, onPick: () => createDocument('excel', t('excel.untitled'), {}) },
      { id: 'budget', name: t('excel.budget'), art: <span>{t('excel.budget')}</span>, onPick: budget },
    ]} />}
  </Frame>
}
