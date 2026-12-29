import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Delete20Regular } from '@fluentui/react-icons'

import { rasterize, recognize, SIDE, type Recognition } from './digits'

const SIZE = 560
type Stroke = [number, number][]

function Pixels({ data, side, label }: { data: Float32Array; side: number; label?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    const highest = Math.max(.001, ...data)
    const image = context.createImageData(side, side)
    data.forEach((value, index) => {
      const light = Math.round(value / highest * 255)
      image.data.set([light, light, light, 255], index * 4)
    })
    context.putImageData(image, 0, 0)
  }, [data, side])
  return <canvas ref={canvas} width={side} height={side} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label} />
}

/* Digits ML: the network runs in the browser of whoever draws. */
export function DigitsApp() {
  const { t } = useTranslation('kiosk')
  const canvas = useRef<HTMLCanvasElement>(null)
  const strokes = useRef<Stroke[]>([])
  const drawing = useRef(false)
  const [input, setInput] = useState<Float32Array | null>(null)
  const [result, setResult] = useState<Recognition | null>(null)
  const [elapsed, setElapsed] = useState(0)

  function read() {
    const image = rasterize(strokes.current)
    setInput(image)
    if (!image) return setResult(null)
    const start = performance.now()
    setResult(recognize(image))
    setElapsed(performance.now() - start)
  }
  function point(event: PointerEvent<HTMLCanvasElement>): [number, number] {
    const box = event.currentTarget.getBoundingClientRect()
    return [(event.clientX - box.left) / box.width * SIZE, (event.clientY - box.top) / box.height * SIZE]
  }
  function draw(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return
    const context = canvas.current?.getContext('2d')
    const stroke = strokes.current.at(-1)
    if (!context || !stroke) return
    const next = point(event)
    const previous = stroke.at(-1) ?? next
    stroke.push(next)
    context.lineWidth = 34
    context.lineCap = 'round'
    context.strokeStyle = '#fff'
    context.beginPath()
    context.moveTo(...previous)
    context.lineTo(...next)
    context.stroke()
  }
  function lift() {
    if (!drawing.current) return
    drawing.current = false
    read()
  }
  function clear() {
    strokes.current = []
    canvas.current?.getContext('2d')?.clearRect(0, 0, SIZE, SIZE)
    setInput(null)
    setResult(null)
  }

  const sure = result ? result.scores[result.digit] : 0
  return <div className="ki-digits">
    <section>
      <h1>{t('digits.title')}</h1><p>{t('digits.body')}</p>
      <canvas ref={canvas} className="ki-ink" width={SIZE} height={SIZE} role="img" aria-label={t('digits.canvas')}
        onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); drawing.current = true; strokes.current.push([]); draw(event) }}
        onPointerMove={draw} onPointerUp={lift} onPointerCancel={lift} />
      <button type="button" className="ki-button" disabled={!input} onClick={clear}><Delete20Regular />{t('digits.clear')}</button>
    </section>
    <section>
      <div className="ki-digit" role="status" data-sure={sure > .6}><strong>{result ? result.digit : '?'}</strong>
        <p>{result ? t(sure > .6 ? 'digits.sure' : 'digits.unsure', { percent: Math.round(sure * 100) }) : t('digits.waiting')}<small>{result && t('digits.time', { value: elapsed.toFixed(1) })}</small></p></div>
      <ol className="ki-scores" aria-label={t('digits.scores')}>{Array.from({ length: 10 }, (_, digit) => {
        const value = result?.scores[digit] ?? 0
        return <li key={digit} data-best={!!result && digit === result.digit}><b>{digit}</b><i style={{ '--value': value } as React.CSSProperties} /><span>{Math.round(value * 100)} %</span></li>
      })}</ol>
      {input && result && <div className="ki-network">
        <figure><Pixels data={input} side={SIDE} label={t('digits.input')} /><figcaption>{t('digits.input')}</figcaption></figure>
        <figure><div>{result.features.map((feature, index) => <Pixels key={index} data={feature} side={14} />)}</div><figcaption>{t('digits.features')}</figcaption></figure></div>}
      <p className="ki-small">{t('digits.origin')}</p>
    </section>
  </div>
}
