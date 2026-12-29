import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../core/state/system.store'
import { placeLight, placePicture, type SpaceId } from '../core/oasis.assets'
import { useOasisStore } from '../core/oasis.store'
import { PlaceShape } from './depth'
import { pressWorld, shownHolograms } from './holograms'
import { normalize, RAD } from './math'
import { WorldRenderer } from './renderer'
import { stage } from './stage'

const editable = (target: EventTarget | null) => target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'IFRAME'].includes(target.tagName))

async function picture(source: string) {
  const image = new Image()
  image.src = source
  await image.decode()
  return image
}

/* The space around the visitor: a place, its holograms and its windows. */
export function World({ space, dim, paused, free, concealed, reducedMotion, onReady, children }: {
  space: SpaceId
  /* How much light the place keeps. */
  dim: number
  paused: boolean
  /* The visitor may touch the holograms. */
  free: boolean
  /* Dark until it is recognized. */
  concealed?: boolean
  reducedMotion: boolean
  onReady?: () => void
  children?: ReactNode
}) {
  const { t } = useTranslation('oasis')
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const camera = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const ready = useRef(onReady)
  const [flat, setFlat] = useState(false)
  const lean = useOasisStore(state => state.lean)
  const simple = useSystemStore(state => state.preferences.graphicsQuality !== 'full')
  const live = space === 'camera'

  useEffect(() => { ready.current = onReady })
  useEffect(() => {
    stage.lean = lean
    stage.reduced = reducedMotion
    stage.free = free
    stage.toDim = dim
    stage.through = live
    stage.redraw()
  }, [dim, free, lean, live, reducedMotion])

  /* THE EYE */
  useEffect(() => {
    if (!host.current || !canvas.current) return
    const surface = host.current
    Object.assign(stage, { host: surface, camera: camera.current, ring: ring.current, holograms: shownHolograms })
    try {
      stage.renderer = new WorldRenderer(canvas.current)
    } catch {
      // Without WebGL 2 the place is a still picture; everything else works.
      stage.renderer = null
      queueMicrotask(() => setFlat(true))
    }
    const measure = () => stage.resize(surface.clientWidth, surface.clientHeight, Math.min(window.devicePixelRatio, simple ? 1 : 1.75))
    const observer = new ResizeObserver(measure)
    observer.observe(surface)
    measure()
    return () => {
      observer.disconnect()
      stage.leave()
      stage.renderer?.dispose()
      Object.assign(stage, { host: null, camera: null, ring: null, renderer: null, holograms: () => [] })
    }
  }, [simple])

  useEffect(() => {
    if (paused) return
    let frame = 0, last = performance.now()
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const delta = Math.min(.1, Math.max(.001, (now - last) / 1000))
      last = now
      if (!stage.worn) stage.frame(now, delta)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [paused])

  /* THE PLACE */
  useEffect(() => {
    let current = true
    const { renderer } = stage
    const id = space === 'camera' ? 'loft' : space
    const small = simple || !renderer || renderer.gl.getParameter(renderer.gl.MAX_TEXTURE_SIZE) < 8192 || window.matchMedia('(max-width: 760px), (pointer: coarse)').matches
    if (concealed) stage.conceal()
    void Promise.all([picture(placePicture(id, small ? '-small' : '')), space === 'camera' ? PlaceShape.open() : PlaceShape.load(placePicture(id, '-depth'))])
      .then(([image, shape]) => {
        if (!current) return
        stage.shape = shape
        if (renderer) {
          renderer.setPicture(image, image.naturalWidth)
          renderer.setShape(shape)
          renderer.sun = normalize(placeLight[space].sun)
          renderer.sunColor = placeLight[space].color
        }
        // The mesh recognizes the new place from where the visitor stands.
        stage.scan([0, -1, 0], true)
        ready.current?.()
      }).catch(() => { if (current) ready.current?.() })
    return () => { current = false }
    // Hiding the place again does not load it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [space, simple])

  /* THE ROOM OF THE VISITOR: the picture of the camera never leaves the page. */
  useEffect(() => {
    if (!live || paused) return
    let stream: MediaStream | null = null, current = true
    const element = video.current
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } }, audio: false }).then(found => {
      if (!current || !element) { found.getTracks().forEach(track => track.stop()); return }
      stream = found
      element.srcObject = found
      void element.play()
    }).catch(() => {
      if (!current) return
      useOasisStore.getState().set({ space: 'loft' })
      useOasisStore.getState().tell('settings.cameraDenied')
    })
    return () => { current = false; stream?.getTracks().forEach(track => track.stop()) }
  }, [live, paused])

  /* LOOKING AROUND */
  useEffect(() => {
    if (paused) return
    const move = (event: PointerEvent) => {
      const box = host.current?.getBoundingClientRect()
      if (!box || stage.worn) return
      stage.pointer = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height, inside: true }
      if (ring.current) {
        const over = event.pointerType !== 'touch' && (event.target === canvas.current || stage.dragging)
        ring.current.dataset.over = over ? 'world' : 'window'
      }
    }
    const out = () => { stage.pointer = { ...stage.pointer, inside: false }; if (ring.current) ring.current.dataset.over = 'window' }
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || editable(event.target) || event.ctrlKey || event.metaKey || event.altKey) return
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key]
      if (!step || (event.target instanceof HTMLElement && event.target.closest('[role="grid"], [role="tablist"]'))) return
      event.preventDefault()
      stage.look(stage.toYaw + step[0] * 12 * RAD, stage.toPitch + step[1] * 9 * RAD)
    }
    window.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', out)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', out)
      window.removeEventListener('keydown', key)
    }
  }, [paused])

  function press(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    if (free && pressWorld()) return
    const from = { x: event.clientX, y: event.clientY, yaw: stage.toYaw, pitch: stage.toPitch }
    const target = event.currentTarget
    let far = 0
    target.setPointerCapture(event.pointerId)
    const move = (next: PointerEvent) => {
      const dx = next.clientX - from.x, dy = next.clientY - from.y
      far = Math.max(far, Math.hypot(dx, dy))
      if (far > 5) stage.look(from.yaw - Math.atan(dx / stage.focal) * 1.25, from.pitch + Math.atan(dy / stage.focal) * 1.25)
    }
    const end = () => {
      target.removeEventListener('pointermove', move)
      target.removeEventListener('pointerup', end)
      target.removeEventListener('pointercancel', end)
      if (far > 5 || !free) return
      const { selected, set, start } = useOasisStore.getState()
      if (selected !== null || start !== 'closed') { set({ selected: null, start: 'closed' }); return }
      // A tap on a wall or on the floor shows the mesh that knows it.
      const hit = stage.shape.hit(stage.ray)
      if (hit) stage.scan(hit.position)
    }
    target.addEventListener('pointermove', move)
    target.addEventListener('pointerup', end)
    target.addEventListener('pointercancel', end)
  }

  return (
    <div ref={host} className="oa-world" data-flat={flat} style={flat && !live ? { backgroundImage: `url("${placePicture(space, '-thumbnail')}")` } : undefined}>
      {live && <video ref={video} muted playsInline aria-hidden="true" />}
      <canvas ref={canvas} role="img" aria-label={t('world.label', { place: t(`places.${space}`) })} onPointerDown={press}
        onWheel={event => {
          const { selected, holograms, changeHologram } = useOasisStore.getState(), item = holograms.find(one => one.id === selected)
          if (free && item) changeHologram(item.id, { size: Math.max(.3, Math.min(4, item.size * Math.exp(-event.deltaY / 900))) })
          else stage.look(stage.toYaw + (event.deltaX + (event.shiftKey ? event.deltaY : 0)) / 900, stage.toPitch - (event.shiftKey ? 0 : event.deltaY) / 1400)
        }} />
      <div ref={camera} className="oa-camera">
        {children}
        <span ref={ring} className="oa-ring" data-over="window" aria-hidden="true" />
      </div>
    </div>
  )
}
