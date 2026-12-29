import { useEffect, useState } from 'react'

import { useOasisStore } from '../core/oasis.store'
import { anglesOf, cross, normalize, perspective, RAD, scale, viewOf, add, sub, type Ray, type Vec3 } from '../world/math'
import type { Eye } from '../world/renderer'
import { stage } from '../world/stage'
import { Hand, toggleStart, useHeadset } from './hand'
import { followPanels, shownPanels } from './panels'
import { xrSystem, xrWindow, type XRInput, type XRMode, type XRReference, type XRSessionLike } from './webxr.types'

/* WHICH GLASSES ARE CONNECTED */
const support = { vr: false, ar: false }
const waiting = new Set<() => void>()
async function look() {
  const xr = xrSystem(), ask = (mode: XRMode) => xr?.isSessionSupported(mode).catch(() => false) ?? false
  const [vr, ar] = await Promise.all([ask('immersive-vr'), ask('immersive-ar')])
  Object.assign(support, { vr: !!vr, ar: !!ar })
  const { headset, set } = useOasisStore.getState()
  if (headset !== 'inside') set({ headset: support.vr || support.ar ? 'available' : 'none' })
  waiting.forEach(tell => tell())
}
export function useHeadsetSupport() {
  const [found, setFound] = useState({ ...support })
  useEffect(() => {
    const tell = () => setFound({ ...support })
    waiting.add(tell)
    void look()
    const xr = xrSystem()
    xr?.addEventListener('devicechange', look)
    return () => { waiting.delete(tell); xr?.removeEventListener('devicechange', look) }
  }, [])
  return found
}

/* What helps to understand a problem with some glasses. It is only shown to
   the visitor, who decides whether to send it. */
let last = 'none'
export function headsetReport(): string {
  const gl = stage.renderer?.gl, info = gl?.getExtension('WEBGL_debug_renderer_info')
  return [
    `Oasis: ${useOasisStore.getState().space}`, `VR: ${support.vr} · AR: ${support.ar}`, `Last session: ${last}`,
    `Graphics: ${gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'no WebGL 2'}`, `Browser: ${navigator.userAgent}`,
  ].join('\n')
}

/* WEARING THEM */
function put(practice: boolean) {
  const unfollow = followPanels()
  stage.worn = true
  if (stage.host) stage.host.dataset.worn = 'true'
  useHeadset.setState({ practice, typing: null })
  useOasisStore.getState().set({ headset: 'inside' })
  return () => {
    unfollow()
    stage.worn = false
    stage.leave = () => undefined
    stage.eye = [0, 0, 0]
    stage.toYaw = stage.yaw
    stage.pitch = stage.toPitch = 0
    stage.through = useOasisStore.getState().space === 'camera'
    if (stage.host) delete stage.host.dataset.worn
    stage.anchors.forEach(({ element }) => { element.style.translate = '' })
    useHeadset.setState({ practice: false, typing: null })
    useOasisStore.getState().set({ headset: support.vr || support.ar ? 'available' : 'none' })
    if (stage.host) stage.resize(stage.host.clientWidth, stage.host.clientHeight, stage.density)
  }
}
function show(framebuffer: WebGLFramebuffer | null, eyes: readonly Eye[], hands: readonly Hand[], now: number) {
  const { renderer } = stage
  if (!renderer) return
  const scene = { ...stage.scene(now), panels: shownPanels(), beams: hands.map(hand => ({ from: hand.ray.origin, to: hand.point, normal: hand.normal, pressed: hand.pressed })) }
  renderer.begin(framebuffer, scene.through)
  eyes.forEach(eye => renderer.draw(eye, scene))
}
const face = (m: Float32Array) => {
  const { yaw, pitch } = anglesOf([-m[8], -m[9], -m[10]])
  Object.assign(stage, { eye: [m[12], m[13], m[14]], yaw, pitch, toYaw: yaw, toPitch: pitch })
}

let entering = false
export async function enterHeadset(mode: XRMode): Promise<void> {
  const xr = xrSystem(), { renderer } = stage
  if (!xr || !renderer || stage.worn || entering) return
  entering = true
  let session: XRSessionLike | null = null
  try {
    session = await xr.requestSession(mode, { optionalFeatures: ['hand-tracking'] })
    const { gl } = renderer, { XRWebGLLayer, XRRigidTransform } = xrWindow()
    await (gl as unknown as { makeXRCompatible: () => Promise<void> }).makeXRCompatible()
    const layer = new XRWebGLLayer(session, gl, { antialias: true, alpha: mode === 'immersive-ar' })
    session.updateRenderState({ baseLayer: layer, depthNear: .05, depthFar: 200 })
    const base = await session.requestReferenceSpace('local')
    /* What was before the visitor on the screen stays before them. */
    let yaw = stage.yaw
    const turned = (): XRReference => base.getOffsetReferenceSpace(new XRRigidTransform({}, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }))
    let space = turned()
    const rotate = (side: number) => { yaw += side * 30 * RAD; space = turned() }
    const hands = new Map<XRInput, Hand>(), worn = session, remove = put(false), starts = new WeakMap<Hand, boolean>()
    let main: Hand | null = null, before = performance.now(), frames = 0
    const began = before
    if (mode === 'immersive-ar') stage.through = true
    stage.leave = () => { void worn.end().catch(() => undefined) }
    const hand = (event: Event) => hands.get((event as Event & { readonly inputSource: XRInput }).inputSource)
    worn.addEventListener('selectstart', event => { const one = hand(event); if (one) { main = one; one.press() } })
    worn.addEventListener('selectend', event => { hand(event)?.release() })
    worn.addEventListener('squeezestart', toggleStart)
    worn.addEventListener('end', () => {
      last = `${mode}, ${Math.round(frames / Math.max(1, (performance.now() - began) / 1000))} fps, ${[...hands.keys()].flatMap(item => item.profiles.slice(0, 1)).join(' + ') || 'no hands'}`
      hands.forEach(one => one.drop())
      remove()
    })
    worn.requestAnimationFrame(function tick(_time, frame) {
      worn.requestAnimationFrame(tick)
      const now = performance.now(), delta = Math.min(.1, (now - before) / 1000), pose = frame.getViewerPose(space)
      before = now
      frames++
      if (!pose) return
      face(pose.transform.matrix)
      const sources = [...worn.inputSources]
      for (const [input, one] of hands) if (!sources.includes(input)) { one.drop(); hands.delete(input); if (main === one) main = null }
      for (const input of sources) {
        const found = frame.getPose(input.targetRaySpace, space)
        if (!found) continue
        let one = hands.get(input)
        if (!one) hands.set(input, one = new Hand())
        main ??= one
        const m = found.transform.matrix
        const ray: Ray = { origin: [m[12], m[13], m[14]], direction: normalize([-m[8], -m[9], -m[10]]) }
        // One hand at a time uses the windows; the other only points.
        if (one === main || one.pressed) one.aim(ray)
        else one.ray = ray
        const { gamepad } = input
        if (!gamepad) continue
        const [x = 0, y = 0, sx = x, sy = y] = gamepad.axes
        one.stick(sx, sy, delta, rotate)
        const menu = !!gamepad.buttons[4]?.pressed
        if (menu && !starts.get(one)) toggleStart()
        starts.set(one, menu)
      }
      if (main) stage.ray = main.ray
      stage.advance(now, delta)
      const eyes: Eye[] = pose.views.flatMap(view => {
        const port = layer.getViewport(view)
        return port ? [{ view: view.transform.inverse.matrix, projection: view.projectionMatrix, viewport: [port.x, port.y, port.width, port.height] as const }] : []
      })
      show(layer.framebuffer, eyes, main ? [main] : [], now)
    })
  } catch {
    void session?.end().catch(() => undefined)
    useOasisStore.getState().tell('headset.failed')
  } finally { entering = false }
}

/* PRACTICE: the picture of both eyes on the screen, with the mouse as a hand. */
export function startPractice() {
  const { renderer } = stage
  if (!renderer || stage.worn) return
  const remove = put(true), hand = new Hand(), { canvas } = renderer
  let request = 0, before = performance.now()
  const pointer = { x: .5, y: .5, looking: false }
  // The mouse is read before the windows of the page notice it.
  const own = (event: Event) => !(event.target instanceof Element && event.target.closest('[data-practice]'))
  const move = (event: PointerEvent) => {
    if (!event.isTrusted) return
    const half = window.innerWidth / 2
    pointer.x = (event.clientX % half) / half
    pointer.y = event.clientY / window.innerHeight
    if (pointer.looking) stage.look(stage.toYaw - event.movementX / 500, stage.toPitch + event.movementY / 500)
  }
  const down = (event: PointerEvent) => { if (!event.isTrusted || !own(event)) return; event.preventDefault(); if (event.button === 2) pointer.looking = true; else hand.press() }
  const up = (event: PointerEvent) => { if (!event.isTrusted || !own(event)) return; if (pointer.looking) pointer.looking = false; else hand.release() }
  const wheel = (event: WheelEvent) => hand.stick(0, Math.sign(event.deltaY), .12, () => undefined)
  const key = (event: KeyboardEvent) => {
    if (event.key === 'Escape') { event.stopImmediatePropagation(); stage.leave() }
    else if (event.key === ' ' && !useHeadset.getState().typing) { event.preventDefault(); toggleStart() }
  }
  const menu = (event: Event) => event.preventDefault()
  const listeners = [['pointermove', move], ['pointerdown', down], ['pointerup', up], ['wheel', wheel], ['keydown', key], ['contextmenu', menu]] as const
  for (const [name, action] of listeners) window.addEventListener(name, action as EventListener, true)
  stage.leave = () => {
    cancelAnimationFrame(request)
    for (const [name, action] of listeners) window.removeEventListener(name, action as EventListener, true)
    hand.drop()
    remove()
  }
  request = requestAnimationFrame(function tick() {
    request = requestAnimationFrame(tick)
    const now = performance.now(), delta = Math.min(.1, (now - before) / 1000), k = 1 - Math.exp(-delta * 10)
    before = now
    const w = Math.round(window.innerWidth * stage.density), h = Math.round(window.innerHeight * stage.density)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    stage.yaw += (stage.toYaw - stage.yaw) * k
    stage.pitch += (stage.toPitch - stage.pitch) * k
    stage.eye = [0, 0, 0]
    const view = viewOf([0, 0, 0], stage.yaw, stage.pitch), fov = 84 * RAD, tan = Math.tan(fov / 2), aspect = w / 2 / h
    const right: Vec3 = [view[0], view[4], view[8]], up3: Vec3 = [view[1], view[5], view[9]], front = scale(cross(right, up3), -1)
    const target = add(scale(front, 1.6), add(scale(right, (pointer.x * 2 - 1) * tan * aspect * 1.6), scale(up3, (1 - pointer.y * 2) * tan * 1.6)))
    const origin = add(add(scale(right, .2), scale(up3, -.3)), scale(front, .25))
    hand.aim({ origin, direction: normalize(sub(target, origin)) })
    stage.ray = hand.ray
    stage.advance(now, delta)
    const eyes = [-1, 1].map((side, i): Eye => ({
      view: viewOf(scale(right, side * .032), stage.yaw, stage.pitch), projection: perspective(fov, aspect, .05, 200),
      viewport: [Math.round(i * w / 2), 0, Math.round(w / 2), h],
    }))
    show(null, eyes, [hand], now)
  })
}
