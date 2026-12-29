import { useState } from 'react'

export interface ChartPoint { readonly at: number; readonly value: number }

const W = 600
const H = 170

/* One measure over the last minute. */
export function PortalChart({ title, points, highest, unit, format }: {
  title: string
  points: readonly ChartPoint[]
  highest: number
  unit: string
  format: (at: number) => string
}) {
  const [over, setOver] = useState<number | null>(null)
  const last = points.at(-1)
  const x = (index: number) => W - (points.length - 1 - index) * (W / 59)
  const y = (value: number) => H - Math.min(1, value / highest) * (H - 10)
  const line = points.map((point, index) => `${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`).join('L')
  const index = over === null ? null : Math.max(0, Math.min(points.length - 1, Math.round(points.length - 1 - (1 - over) * 59)))
  const point = index === null ? undefined : points[index]

  return <figure className="dp-chart">
    <figcaption>{title}<strong>{last ? Math.round(last.value) : '—'} {unit}</strong></figcaption>
    <div onPointerMove={event => { const box = event.currentTarget.getBoundingClientRect(); setOver((event.clientX - box.left) / box.width) }} onPointerLeave={() => setOver(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${title}: ${last ? Math.round(last.value) : 0} ${unit}`}>
        {[0, .5, 1].map(part => <line key={part} x1="0" x2={W} y1={H - part * (H - 10)} y2={H - part * (H - 10)} vectorEffect="non-scaling-stroke" />)}
        {points.length > 1 && <><path d={`M${line}L${W} ${H}L${x(0).toFixed(1)} ${H}Z`} data-area /><path d={`M${line}`} vectorEffect="non-scaling-stroke" /></>}
        {point && index !== null && <line data-cross x1={x(index)} x2={x(index)} y1="0" y2={H} vectorEffect="non-scaling-stroke" />}
      </svg>
      <span>{Math.round(highest)}</span><span>{Math.round(highest / 2)}</span><span>0</span>
      {point && index !== null && <output style={{ left: `${Math.max(12, Math.min(88, x(index) / W * 100))}%`, top: `${y(point.value) / H * 100}%` }}><strong>{point.value.toFixed(1)} {unit}</strong>{format(point.at)}</output>}
    </div>
  </figure>
}
