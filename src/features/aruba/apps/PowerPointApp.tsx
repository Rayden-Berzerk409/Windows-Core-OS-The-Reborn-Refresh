import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Add48Regular, Delete20Regular, Play20Regular, SlideAdd20Regular } from '@fluentui/react-icons'

import { useKeepAwake } from '../core/aruba.hooks'
import { nextId, useArubaStore } from '../core/aruba.store'
import type { Deck, DocumentOf, Slide } from '../core/aruba.types'
import { createDocument, useOpened } from '../core/aruba.documents'
import { Frame } from '../desktop/Frame'
import { DocumentHome, DocumentTitle, SaveButton } from './documents'

/* background, ink and accent */
const themes = [['#ffffff', '#1f2a30', '#c43e1c'], ['#073b4c', '#ffffff', '#5fd3cb'], ['#2b1b47', '#ffffff', '#ffb454'], ['#eef6f4', '#10403b', '#0b8f8a']] as const
const layouts = ['title', 'content', 'columns'] as const
const newSlide = (layout: Slide['layout'], title = '', body = '', second = ''): Slide => ({ id: nextId('slide'), layout, title, body, second })

function SlideView({ slide, theme, onEdit }: { slide: Slide; theme: number; onEdit?: (patch: Partial<Slide>) => void }) {
  const { t } = useTranslation('aruba')
  const [background, ink, accent] = themes[theme] ?? themes[0]
  const field = (key: 'title' | 'body' | 'second'): ReactNode => onEdit
    ? <textarea data-field={key} value={slide[key]} placeholder={t(`slides.${key}`)} aria-label={t(`slides.${key}`)} spellCheck={false} onChange={event => onEdit({ [key]: event.target.value })} />
    : <div data-field={key}>{slide[key]}</div>
  return <div className="aruba-slide" data-layout={slide.layout} style={{ '--slide': background, '--slide-ink': ink, '--slide-accent': accent } as CSSProperties}>
    {field('title')}{field('body')}{slide.layout === 'columns' && field('second')}</div>
}

function Show({ deck, from, onEnd }: { deck: Deck; from: number; onEnd: () => void }) {
  const { t } = useTranslation('aruba')
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(from)
  useKeepAwake(true)
  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
    return () => element?.close()
  }, [])
  const go = (step: number) => {
    if (index + step > deck.slides.length) onEnd()
    else setIndex(Math.max(0, index + step))
  }
  return <dialog ref={dialog} className="aruba-show" aria-label={t('slides.present')} onCancel={event => { event.preventDefault(); onEnd() }}
    onClick={event => go(event.clientX < window.innerWidth * .2 ? -1 : 1)}
    onKeyDown={event => {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(event.key)) { event.preventDefault(); go(1) }
      if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)) { event.preventDefault(); go(-1) }
    }}>
    {deck.slides[index] ? <SlideView key={index} slide={deck.slides[index]} theme={deck.theme} /> : <p>{t('slides.end')}</p>}
  </dialog>
}

function Editor({ document: file }: { document: DocumentOf<'powerpoint'> }) {
  const { t } = useTranslation('aruba')
  const [current, setCurrent] = useState(0)
  const [showing, setShowing] = useState(false)
  const deck = file.content
  const index = Math.min(current, deck.slides.length - 1)
  const slide = deck.slides[index]
  const write = (patch: Partial<Deck>) => useArubaStore.getState().editDocument(file.id, { content: { ...deck, ...patch } })
  const edit = (patch: Partial<Slide>) => write({ slides: deck.slides.map(item => item.id === slide.id ? { ...item, ...patch } : item) })

  return <div className="aruba-powerpoint">
    <div className="aruba-ribbon" role="toolbar" aria-label={t('slides.tools')}>
      <button type="button" data-text onClick={() => { write({ slides: [...deck.slides.slice(0, index + 1), newSlide('content'), ...deck.slides.slice(index + 1)] }); setCurrent(index + 1) }}><SlideAdd20Regular />{t('slides.new')}</button>
      <select aria-label={t('slides.layout')} value={slide.layout} onChange={event => edit({ layout: layouts.find(id => id === event.target.value) })}>
        {layouts.map(id => <option key={id} value={id}>{t(`slides.layouts.${id}`)}</option>)}</select>
      {themes.map(([background, , accent], id) => <button key={id} type="button" className="aruba-swatch" aria-label={t('slides.theme', { number: id + 1 })} aria-pressed={deck.theme === id}
        style={{ background: `linear-gradient(135deg, ${background} 55%, ${accent} 55%)` }} onClick={() => write({ theme: id })} />)}
      <button type="button" aria-label={t('slides.delete')} title={t('slides.delete')} disabled={deck.slides.length === 1} onClick={() => write({ slides: deck.slides.filter(item => item.id !== slide.id) })}><Delete20Regular /></button>
      <button type="button" data-primary onClick={() => setShowing(true)}><Play20Regular />{t('slides.present')}</button>
    </div>
    <nav>{deck.slides.map((item, id) => <button key={item.id} type="button" aria-label={t('slides.number', { number: id + 1 })} data-selected={id === index} onClick={() => setCurrent(id)}>
      <span>{id + 1}</span><SlideView slide={item} theme={deck.theme} /></button>)}</nav>
    <main><SlideView key={slide.id} slide={slide} theme={deck.theme} onEdit={edit} /></main>
    {showing && <Show deck={deck} from={index} onEnd={() => setShowing(false)} />}
  </div>
}

export function PowerPointApp() {
  const { t } = useTranslation('aruba')
  const file = useOpened('powerpoint')
  return <Frame app="powerpoint" title={file && <DocumentTitle document={file} />} tools={file && <SaveButton document={file} />}>
    {file ? <Editor key={file.id} document={file} /> : <DocumentHome app="powerpoint" templates={[
      { id: 'blank', name: t('files.blank'), art: <Add48Regular />, onPick: () => createDocument('powerpoint', t('slides.untitled'), { theme: 0, slides: [newSlide('title')] }) },
      { id: 'idea', name: t('slides.idea.name'), art: <span>{t('slides.idea.name')}</span>, onPick: () => createDocument('powerpoint', t('slides.idea.name'), { theme: 1, slides: [
        newSlide('title', t('slides.idea.title'), t('slides.idea.subtitle')),
        newSlide('content', t('slides.idea.problem'), t('slides.idea.problemBody')),
        newSlide('columns', t('slides.idea.plan'), t('slides.idea.now'), t('slides.idea.later')),
      ] }) },
    ]} />}
  </Frame>
}
