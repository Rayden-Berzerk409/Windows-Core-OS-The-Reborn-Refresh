import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft20Regular, ChevronRight20Regular, Dismiss16Regular } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { useOasisStore } from '../core/oasis.store'

const keyOf = (day: Date) => `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`

export function CalendarApp() {
  const { t } = useTranslation('oasis')
  const language = useSystemStore(state => state.preferences.displayLanguage)
  const [today] = useState(() => new Date())
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [chosen, setChosen] = useState(today)
  const [text, setText] = useState('')
  const appointments = useOasisStore(state => state.appointments)
  const { appoint, cancel } = useOasisStore.getState()
  const format = (options: Intl.DateTimeFormatOptions, day: Date) => new Intl.DateTimeFormat(language, options).format(day)
  const first = language === 'es' ? 1 : 0, lead = (month.getDay() - first + 7) % 7
  const days = Array.from({ length: 42 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - lead + 1))
  const step = (by: number) => () => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1))
  const own = appointments.filter(item => item.day === keyOf(chosen))
  return <div className="oa-split oa-calendar">
    <section><header><h2>{format({ month: 'long', year: 'numeric' }, month)}</h2>
      <button type="button" aria-label={t('calendar.previous')} onClick={step(-1)}><ChevronLeft20Regular /></button><button type="button" aria-label={t('calendar.next')} onClick={step(1)}><ChevronRight20Regular /></button></header>
      <div>{days.slice(0, 7).map(day => <small key={day.getDay()}>{format({ weekday: 'short' }, day)}</small>)}
        {days.map(day => <button key={keyOf(day)} type="button" aria-pressed={keyOf(day) === keyOf(chosen)} data-today={keyOf(day) === keyOf(today)} data-other={day.getMonth() !== month.getMonth()}
          data-busy={appointments.some(item => item.day === keyOf(day))} aria-label={format({ dateStyle: 'full' }, day)} onClick={() => setChosen(day)}>{day.getDate()}</button>)}</div></section>
    <article><h2>{format({ weekday: 'long', day: 'numeric', month: 'long' }, chosen)}</h2>
      {own.length ? <ul className="oa-list">{own.map(item => <li key={item.id}><span>{item.text}</span><button type="button" aria-label={t('calendar.remove')} onClick={() => cancel(item.id)}><Dismiss16Regular /></button></li>)}</ul> : <p>{t('calendar.empty')}</p>}
      <form onSubmit={event => { event.preventDefault(); if (text.trim()) { appoint(keyOf(chosen), text.trim()); setText('') } }}>
        <input value={text} maxLength={80} placeholder={t('calendar.placeholder')} aria-label={t('calendar.placeholder')} onChange={event => setText(event.target.value)} />
        <button type="submit" data-primary disabled={!text.trim()}>{t('calendar.add')}</button></form></article>
  </div>
}
