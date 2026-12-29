import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Add20Regular, ArrowDownload24Regular, ArrowRedo24Regular, ArrowUndo24Regular, ArrowUpRight24Regular, Circle24Regular,
  Cursor24Regular, Delete24Regular, Dismiss16Regular, Eraser24Regular, Grid24Regular, HandDraw24Regular, Highlight24Regular,
  LayoutColumnThree24Regular, NoteAdd24Regular, Square24Regular, Subtract20Regular, TextT24Regular,
} from '@fluentui/react-icons'

import { nextId } from '../core/aruba.store'
import { noteColors, type Board, type BoardItem, type BoardShape, type NoteColor } from '../core/aruba.types'
import { drawBackground, drawItem, exportBoard, noteWidth, touches, type Camera, type Drawable } from './board-drawing'

type Tool = 'move' | 'pen' | 'highlighter' | 'eraser' | 'note' | 'text' | BoardShape
const inks = ['#1b1b1f', '#0a64ad', '#0b8f8a', '#c4314b', '#e8710a', '#7a43b6']
const lights = ['#ffe11a', '#7cf2d0', '#ff8fc4', '#8fd0ff']
const sizes = [3, 6, 12]
const backgrounds = ['dots', 'grid', 'plain'] as const

const limit = (scale: number) => Math.min(4, Math.max(.2, scale))

/* The app that gives Aruba its purpose. Every finger and pen draws its own
   stroke, so several people can write at the same time. */
export function Whiteboard({ board, name, onChange }: { board: Board; name: string; onChange: (board: Board) => void }) {
  const { t } = useTranslation('aruba')
  const area = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLCanvasElement>(null)
  const wet = useRef<HTMLCanvasElement>(null)
  const live = useRef(new Map<number, Drawable>())
  const latest = useRef(board)
  const grab = useRef<{ id: number; x: number; y: number; camera: Camera } | null>(null)
  const drag = useRef<{ id: string; dx: number; dy: number; from: Board } | null>(null)
  const erased = useRef<Board | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, scale: 1 })
  const [tool, setTool] = useState<Tool>('pen')
  const [ink, setInk] = useState(inks[0])
  const [light, setLight] = useState(lights[0])
  const [thickness, setThickness] = useState(sizes[1])
  const [noteColor, setNoteColor] = useState<NoteColor>('yellow')
  const [past, setPast] = useState<readonly Board[]>([])
  const [future, setFuture] = useState<readonly Board[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const highlighter = tool === 'highlighter'
  const drawing = tool === 'pen' || highlighter || tool === 'rect' || tool === 'ellipse' || tool === 'arrow'

  // Several strokes may finish before the board is drawn again.
  useEffect(() => { latest.current = board }, [board])

  const put = useCallback((next: Board) => { latest.current = next; onChange(next) }, [onChange])
  const commit = useCallback((next: Board, before = latest.current) => {
    setPast(list => [...list.slice(-60), before])
    setFuture([])
    put(next)
  }, [put])
  const setItems = (items: readonly BoardItem[], before?: Board) => commit({ ...latest.current, items }, before)

  const undo = useCallback(() => {
    if (!past.length) return
    setFuture([latest.current, ...future])
    setPast(past.slice(0, -1))
    put(past[past.length - 1])
  }, [future, past, put])
  const redo = useCallback(() => {
    if (!future.length) return
    setPast([...past, latest.current])
    setFuture(future.slice(1))
    put(future[0])
  }, [future, past, put])

  useEffect(() => {
    const element = area.current
    if (!element) return
    const observer = new ResizeObserver(() => setSize({ width: element.offsetWidth, height: element.offsetHeight }))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = base.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || !size.width) return
    const ratio = window.devicePixelRatio || 1
    for (const layer of [canvas, wet.current]) if (layer && (layer.width !== Math.round(size.width * ratio) || layer.height !== Math.round(size.height * ratio))) {
      layer.width = Math.round(size.width * ratio)
      layer.height = Math.round(size.height * ratio)
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    drawBackground(context, board.background, camera, size.width, size.height)
    context.setTransform(ratio * camera.scale, 0, 0, ratio * camera.scale, ratio * camera.x, ratio * camera.y)
    for (const item of board.items) if (item.kind !== 'note') drawItem(context, item)
  }, [board, camera, size])

  useEffect(() => {
    const element = area.current
    if (!element) return
    function wheel(event: WheelEvent) {
      event.preventDefault()
      const box = element!.getBoundingClientRect()
      const x = event.clientX - box.left
      const y = event.clientY - box.top
      setCamera(current => {
        if (!event.ctrlKey && event.shiftKey) return { ...current, x: current.x - event.deltaY }
        const scale = limit(current.scale * Math.exp(-event.deltaY * .0014))
        const k = scale / current.scale
        return { scale, x: x - (x - current.x) * k, y: y - (y - current.y) * k }
      })
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [])

  useEffect(() => {
    function key(event: KeyboardEvent) {
      const typing = event.target instanceof HTMLElement && event.target.matches('input, textarea, [contenteditable="true"]')
      if (!area.current?.offsetWidth || typing || !event.ctrlKey) return
      if (event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) redo(); else undo() }
      if (event.key.toLowerCase() === 'y') { event.preventDefault(); redo() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [redo, undo])

  function drawLive() {
    const canvas = wet.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const ratio = window.devicePixelRatio || 1
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.setTransform(ratio * camera.scale, 0, 0, ratio * camera.scale, ratio * camera.x, ratio * camera.y)
    for (const item of live.current.values()) drawItem(context, item)
  }

  function locate(event: { clientX: number; clientY: number }) {
    const box = area.current!.getBoundingClientRect()
    return { x: (event.clientX - box.left - camera.x) / camera.scale, y: (event.clientY - box.top - camera.y) / camera.scale }
  }

  function erase(x: number, y: number) {
    const { items } = latest.current
    const rest = items.filter(item => !touches(item, x, y, 12 / camera.scale))
    if (rest.length !== items.length) put({ ...latest.current, items: rest })
  }

  function down(event: PointerEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget && !(event.target instanceof HTMLCanvasElement)) return
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    setSelected(null)
    const { x, y } = locate(event)
    if (tool === 'move' || event.button === 1) {
      grab.current = { id: event.pointerId, x: event.clientX, y: event.clientY, camera }
    } else if (event.button !== 0) return
    else if (tool === 'eraser') {
      erased.current ??= latest.current
      erase(x, y)
    } else if (tool === 'note' || tool === 'text') {
      const id = nextId('note')
      setItems([...latest.current.items, { kind: 'note', id, color: tool === 'note' ? noteColor : null, x: x - (tool === 'note' ? noteWidth / 2 : 0), y: y - 24, text: '' }])
      setSelected(id)
      setTool('move')
      return
    } else if (tool === 'pen' || tool === 'highlighter') {
      live.current.set(event.pointerId, {
        kind: 'stroke', id: nextId('stroke'), highlighter, color: highlighter ? light : ink,
        size: highlighter ? thickness * 4 : thickness, points: [x, y, event.pressure || .5],
      })
      drawLive()
    } else live.current.set(event.pointerId, { kind: 'shape', id: nextId('shape'), shape: tool, color: ink, size: thickness, x, y, toX: x, toY: y })
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (grab.current?.id === event.pointerId) {
      const { x, y, camera: from } = grab.current
      setCamera({ ...from, x: from.x + event.clientX - x, y: from.y + event.clientY - y })
      return
    }
    if (erased.current && event.buttons) {
      const { x, y } = locate(event)
      erase(x, y)
      return
    }
    const item = live.current.get(event.pointerId)
    if (!item) return
    if (item.kind === 'stroke') {
      const native = event.nativeEvent.getCoalescedEvents?.() ?? []
      const added = (native.length ? native : [event]).flatMap(point => {
        const { x, y } = locate(point)
        return [x, y, point.pressure || .5]
      })
      live.current.set(event.pointerId, { ...item, points: [...item.points, ...added] })
    } else {
      const { x, y } = locate(event)
      live.current.set(event.pointerId, { ...item, toX: x, toY: y })
    }
    drawLive()
  }

  function up(event: PointerEvent<HTMLDivElement>) {
    if (grab.current?.id === event.pointerId) grab.current = null
    if (erased.current) {
      const before = erased.current
      erased.current = null
      if (before !== latest.current) { setPast(list => [...list, before]); setFuture([]) }
    }
    const item = live.current.get(event.pointerId)
    if (!item) return
    live.current.delete(event.pointerId)
    if (item.kind === 'stroke' || Math.hypot(item.toX - item.x, item.toY - item.y) > 4) setItems([...latest.current.items, item])
    drawLive()
  }

  function template() {
    const start = { x: (60 - camera.x) / camera.scale, y: (60 - camera.y) / camera.scale }
    const added = (['good', 'improve', 'actions'] as const).flatMap((column, index): BoardItem[] => {
      const x = start.x + index * 440
      const color = (['green', 'pink', 'aqua'] as const)[index]
      return [
        { kind: 'note', id: nextId('note'), color: null, x, y: start.y, text: t(`board.template.${column}`) },
        { kind: 'shape', id: nextId('shape'), shape: 'rect', color: '#b9c4cb', size: 2, x, y: start.y + 60, toX: x + 416, toY: start.y + 520 },
        ...[0, 1].map((n): BoardItem => ({ kind: 'note', id: nextId('note'), color, x: x + 14 + n * 198, y: start.y + 76, text: '' })),
      ]
    })
    setItems([...latest.current.items, ...added])
    setTool('move')
  }

  const zoom = (factor: number) => setCamera(current => {
    const scale = limit(current.scale * factor)
    const k = scale / current.scale
    return { scale, x: size.width / 2 - (size.width / 2 - current.x) * k, y: size.height / 2 - (size.height / 2 - current.y) * k }
  })
  const button = (id: Tool, icon: React.ReactNode) => (
    <button type="button" aria-label={t(`board.tools.${id}`)} title={t(`board.tools.${id}`)} aria-pressed={tool === id} onClick={() => setTool(id)}>{icon}</button>
  )
  const editNote = (id: string, patch: { text?: string; color?: NoteColor; x?: number; y?: number }) =>
    put({ ...latest.current, items: latest.current.items.map(item => item.id === id && item.kind === 'note' ? { ...item, ...patch } : item) })

  return <div className="aruba-board" data-tool={tool}>
    <div ref={area} className="aruba-board-area" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onContextMenu={event => event.preventDefault()}>
      <canvas ref={base} /><canvas ref={wet} />
      <div className="aruba-board-notes" style={{ transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})` }}>
        {board.items.map(item => item.kind === 'note' && (
          <div key={item.id} className="aruba-note" data-color={item.color ?? 'none'} data-selected={selected === item.id} style={{ left: item.x, top: item.y }}
            onPointerDown={event => {
              setSelected(item.id)
              if (event.target !== event.currentTarget && event.target instanceof HTMLElement && event.target.closest('button')) return
              const { x, y } = locate(event)
              drag.current = { id: item.id, dx: x - item.x, dy: y - item.y, from: latest.current }
            }}
            onPointerMove={event => {
              if (drag.current?.id !== item.id || !event.buttons) return
              const { x, y } = locate(event)
              const moved = { x: x - drag.current.dx, y: y - drag.current.dy }
              if (Math.hypot(moved.x - item.x, moved.y - item.y) * camera.scale < 4 && !event.currentTarget.hasPointerCapture(event.pointerId)) return
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId)
              editNote(item.id, moved)
            }}
            onPointerUp={() => {
              const before = drag.current?.from
              drag.current = null
              if (before && before !== latest.current) { setPast(list => [...list, before]); setFuture([]) }
            }}>
            <textarea value={item.text} placeholder={t(item.color ? 'board.note' : 'board.text')} aria-label={t(item.color ? 'board.note' : 'board.text')}
              spellCheck={false} autoFocus={selected === item.id && !item.text} onFocus={() => setSelected(item.id)}
              onChange={event => editNote(item.id, { text: event.target.value })} />
            {selected === item.id && <div className="aruba-note-tools">
              {item.color && noteColors.map(color => <button key={color} type="button" data-color={color} aria-label={t(`board.colors.${color}`)}
                aria-pressed={item.color === color} onClick={() => { setNoteColor(color); editNote(item.id, { color }) }} />)}
              <button type="button" aria-label={t('board.deleteNote')} onClick={() => setItems(latest.current.items.filter(other => other.id !== item.id))}><Dismiss16Regular /></button>
            </div>}
          </div>
        ))}
      </div>
      {!board.items.length && <p className="aruba-board-hint">{t('board.hint')}</p>}
    </div>

    <div className="aruba-board-bar" role="toolbar" aria-label={t('board.toolbar')}>
      <span>{button('move', <Cursor24Regular />)}{button('pen', <HandDraw24Regular />)}{button('highlighter', <Highlight24Regular />)}{button('eraser', <Eraser24Regular />)}</span>
      {drawing && <span className="aruba-board-options">
        {(highlighter ? lights : inks).map((color, index) => <button key={color} type="button" className="aruba-ink" aria-label={t('board.ink', { number: index + 1 })}
          aria-pressed={(highlighter ? light : ink) === color} style={{ '--ink-color': color } as React.CSSProperties}
          onClick={() => highlighter ? setLight(color) : setInk(color)} />)}
        <hr />
        {sizes.map((value, index) => <button key={value} type="button" className="aruba-size" aria-label={t('board.size', { number: index + 1 })}
          aria-pressed={thickness === value} onClick={() => setThickness(value)}><i style={{ width: 4 + value, height: 4 + value }} /></button>)}
      </span>}
      <span>{button('note', <NoteAdd24Regular />)}{button('text', <TextT24Regular />)}{button('rect', <Square24Regular />)}{button('ellipse', <Circle24Regular />)}{button('arrow', <ArrowUpRight24Regular />)}
        <button type="button" aria-label={t('board.template.label')} title={t('board.template.label')} onClick={template}><LayoutColumnThree24Regular /></button></span>
      <span>
        <button type="button" aria-label={t('board.undo')} title={t('board.undo')} disabled={!past.length} onClick={undo}><ArrowUndo24Regular /></button>
        <button type="button" aria-label={t('board.redo')} title={t('board.redo')} disabled={!future.length} onClick={redo}><ArrowRedo24Regular /></button>
        <button type="button" aria-label={t('board.clear')} title={t('board.clear')} disabled={!board.items.length} onClick={() => setItems([])}><Delete24Regular /></button>
      </span>
    </div>

    <div className="aruba-board-view">
      <button type="button" aria-label={t('board.background')} title={t('board.background')}
        onClick={() => commit({ ...latest.current, background: backgrounds[(backgrounds.indexOf(board.background) + 1) % 3] })}><Grid24Regular /></button>
      <button type="button" aria-label={t('board.export')} title={t('board.export')} disabled={!board.items.length} onClick={() => exportBoard(board, name)}><ArrowDownload24Regular /></button>
      <hr />
      <button type="button" aria-label={t('board.zoomOut')} onClick={() => zoom(1 / 1.25)}><Subtract20Regular /></button>
      <button type="button" data-zoom aria-label={t('board.zoomReset')} onClick={() => setCamera({ x: 0, y: 0, scale: 1 })}>{Math.round(camera.scale * 100)} %</button>
      <button type="button" aria-label={t('board.zoomIn')} onClick={() => zoom(1.25)}><Add20Regular /></button>
    </div>
  </div>
}
