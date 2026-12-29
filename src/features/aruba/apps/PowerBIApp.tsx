import { useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { DataTrending20Regular, Table20Regular } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { Frame } from '../desktop/Frame'

/* Simulated use of three fictional rooms: hours per week and share per day. */
const rooms = [
  { id: 'horizon', hours: [18, 21, 19, 24, 26, 25, 29, 27, 31, 33, 30, 35], days: [22, 27, 21, 19, 11], people: 5.200 },
  { id: 'reef', hours: [12, 11, 15, 14, 17, 19, 16, 20, 21, 19, 24, 23], days: [17, 19, 30, 23, 11], people: 3.400 },
  { id: 'cove', hours: [8, 9, 7, 11, 10, 13, 12, 15, 13, 16, 18, 17], days: [14, 24, 20, 26, 16], people: 7.100 },
] as const
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0)
const WIDTH = 640
const HEIGHT = 250
const LEFT = 40
const BOTTOM = 28

function ticksFor(max: number) {
  const step = [2, 5, 10, 20, 25, 50, 100].find(value => max / value <= 5) ?? 200
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step)
}

export function PowerBIApp() {
  const { t } = useTranslation('aruba')
  const language = useSystemStore(state => state.preferences.displayLanguage)
  const [room, setRoom] = useState<'all' | typeof rooms[number]['id']>('all')
  const [weeks, setWeeks] = useState(12)
  const [table, setTable] = useState(false)
  const [point, setPoint] = useState<number | null>(null)
  const [bar, setBar] = useState<number | null>(null)
  const chosen = rooms.filter(item => room === 'all' || item.id === room)
  const first = 12 - weeks
  const line = Array.from({ length: weeks }, (_, index) => sum(chosen.map(item => item.hours[first + index])))
  const hours = sum(line)
  const days = Array.from({ length: 5 }, (_, day) => Math.round(sum(chosen.map(item => sum(item.hours.slice(first)) * item.days[day] / 100))))
  const before = weeks < 12 ? sum(chosen.flatMap(item => item.hours.slice(first - weeks, first))) : 0
  const format = (value: number, digits = 0) => value.toLocaleString(language, { maximumFractionDigits: digits })
  const meetings = Math.round(hours / .8)
  const kpis = [
    { id: 'meetings', value: format(meetings) },
    { id: 'hours', value: format(hours), note: weeks < 12 && first >= weeks ? t('bi.versus', { value: `${hours >= before ? '+' : ''}${format((hours / before - 1) * 100)} %` }) : undefined },
    { id: 'occupancy', value: `${format(hours / (chosen.length * weeks * 40) * 100)} %` },
    { id: 'people', value: format(sum(chosen.map(item => item.people * sum(item.hours.slice(first)))) / hours, 1) },
  ] as const
  const weekday = (day: number) => new Intl.DateTimeFormat(language, { weekday: 'long' }).format(new Date(2024, 0, 1 + day))
  const lineTicks = ticksFor(Math.max(...line))
  const dayTicks = ticksFor(Math.max(...days))
  const plot = HEIGHT - BOTTOM - 14
  const x = (index: number) => LEFT + 12 + index * (WIDTH - LEFT - 32) / (weeks - 1)
  const y = (value: number, ticks: readonly number[]) => 14 + plot * (1 - value / ticks[ticks.length - 1])
  const slot = (WIDTH - LEFT) / 5

  function follow(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const at = (event.clientX - box.left) / box.width * WIDTH
    setPoint(Math.min(weeks - 1, Math.max(0, Math.round((at - x(0)) / (x(1) - x(0))))))
  }
  const grid = (ticks: readonly number[]) => ticks.map(value => <g key={value}><line x1={LEFT} x2={WIDTH} y1={y(value, ticks)} y2={y(value, ticks)} />
    <text x={LEFT - 8} y={y(value, ticks) + 4} textAnchor="end">{format(value)}</text></g>)

  return <Frame app="powerbi">
    <div className="aruba-bi">
      <header><div><h1>{t('bi.title')}</h1><p>{t('bi.simulated')}</p></div>
        <label>{t('bi.room')}<select value={room} onChange={event => setRoom(rooms.find(item => item.id === event.target.value)?.id ?? 'all')}>
          <option value="all">{t('bi.all')}</option>{rooms.map(item => <option key={item.id} value={item.id}>{t(`bi.rooms.${item.id}`)}</option>)}</select></label>
        <label>{t('bi.period')}<select value={weeks} onChange={event => { setWeeks(Number(event.target.value)); setPoint(null) }}>
          {[12, 6, 4].map(value => <option key={value} value={value}>{t('bi.weeks', { count: value })}</option>)}</select></label>
        <button type="button" aria-pressed={table} onClick={() => setTable(!table)}>{table ? <DataTrending20Regular /> : <Table20Regular />}{t(table ? 'bi.charts' : 'bi.table')}</button>
      </header>
      <div className="aruba-kpis">{kpis.map(item => <article key={item.id}><span>{t(`bi.kpi.${item.id}`)}</span><strong>{item.value}</strong>{'note' in item && item.note && <small>{item.note}</small>}</article>)}</div>

      {table ? <div className="aruba-bi-tables">
        <table><caption>{t('bi.perWeek')}</caption><thead><tr><th>{t('bi.week')}</th><th>{t('bi.kpi.hours')}</th></tr></thead>
          <tbody>{line.map((value, index) => <tr key={index}><td>{first + index + 1}</td><td>{format(value)}</td></tr>)}</tbody></table>
        <table><caption>{t('bi.perDay')}</caption><thead><tr><th>{t('bi.day')}</th><th>{t('bi.kpi.hours')}</th></tr></thead>
          <tbody>{days.map((value, day) => <tr key={day}><td>{weekday(day)}</td><td>{format(value)}</td></tr>)}</tbody></table>
      </div> : <div className="aruba-charts">
        <figure><figcaption>{t('bi.perWeek')}</figcaption>
          <div><svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={t('bi.perWeek')} onPointerMove={follow} onPointerLeave={() => setPoint(null)}>
            {grid(lineTicks)}
            {line.map((_, index) => (weeks < 12 || index % 2 === 0) && <text key={index} x={x(index)} y={HEIGHT - 8} textAnchor="middle">{t('bi.short', { number: first + index + 1 })}</text>)}
            {point !== null && <line data-cross x1={x(point)} x2={x(point)} y1="14" y2={14 + plot} />}
            <polyline points={line.map((value, index) => `${x(index)},${y(value, lineTicks)}`).join(' ')} />
            {point !== null && <circle cx={x(point)} cy={y(line[point], lineTicks)} r="5" />}
          </svg>
          {point !== null && <output style={{ left: `${x(point) / WIDTH * 100}%`, top: `${y(line[point], lineTicks) / HEIGHT * 100}%` }}><strong>{t('bi.hoursValue', { value: format(line[point]) })}</strong>{t('bi.weekNumber', { number: first + point + 1 })}</output>}</div></figure>
        <figure><figcaption>{t('bi.perDay')}</figcaption>
          <div><svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={t('bi.perDay')} onPointerLeave={() => setBar(null)}>
            {grid(dayTicks)}
            {days.map((value, day) => {
              const center = LEFT + slot * (day + .5)
              const top = y(value, dayTicks)
              const base = 14 + plot
              const r = Math.min(4, base - top)
              return <g key={day} onPointerEnter={() => setBar(day)}><rect x={center - slot / 2} y="0" width={slot} height={HEIGHT} fill="transparent" />
                <path data-dim={bar !== null && bar !== day} d={`M${center - 12} ${base}V${top + r}q0 ${-r} ${r} ${-r}h${24 - 2 * r}q${r} 0 ${r} ${r}V${base}Z`} />
                <text x={center} y={HEIGHT - 8} textAnchor="middle">{weekday(day)}</text></g>
            })}
          </svg>
          {bar !== null && <output style={{ left: `${(LEFT + slot * (bar + .5)) / WIDTH * 100}%`, top: `${y(days[bar], dayTicks) / HEIGHT * 100}%` }}><strong>{t('bi.hoursValue', { value: format(days[bar]) })}</strong>{weekday(bar)}</output>}</div></figure>
      </div>}
    </div>
  </Frame>
}
