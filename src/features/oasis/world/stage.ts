import type { PlaceShape } from './depth'
import { PlaceShape as Shape } from './depth'
import {
  add, along, clamp, compose, direction, dot, facing, multiply, normalize, perspective, RAD, scale, sub, turn, viewOf,
  type Mat4, type Ray, type Vec3,
} from './math'
import type { Eye, Scene, ShownHologram, WorldRenderer } from './renderer'

/* CSS pixels that a meter has inside the world, and the meters of a pixel of a
   window at its normal size. */
const UNIT = 1000
export const PIXEL = 1.6 / 900
export const FOV = 62 * RAD

/* A piece of interface that lives in the world. */
export interface Anchor {
  readonly element: HTMLElement
  readonly pose: (delta: number) => { readonly position: Vec3; readonly normal: Vec3; readonly pixel: number }
  matrix?: Mat4
}
type Drag = (ray: Ray, delta: number) => void

/* State of the world that changes on every frame. It stays out of React. */
class Stage {
  readonly anchors = new Map<string, Anchor>()
  yaw = 0; pitch = 0; toYaw = 0; toPitch = 0
  eye: Vec3 = [0, 0, 0]
  pointer = { x: 0, y: 0, inside: false }
  ray: Ray = { origin: [0, 0, 0], direction: [0, 0, -1] }
  shape: PlaceShape = Shape.open()
  renderer: WorldRenderer | null = null
  camera: HTMLElement | null = null
  host: HTMLElement | null = null
  ring: HTMLElement | null = null
  width = 1; height = 1; density = 1
  lean = true
  reduced = false
  /* Only an open session shows and lets touch what it holds. */
  free = false
  dim = 1; toDim = 1
  through = false
  /* While a headset is worn, its own frames move the world. */
  worn = false
  holograms: () => readonly ShownHologram[] = () => []
  private pulse = { origin: [0, 0, 0] as Vec3, startedAt: -1e9, reveal: false }
  private slow = 0
  private hidden = false
  private drag: Drag | null = null
  private last = ''
  /* Whoever wears a headset calls it to leave. */
  leave: () => void = () => undefined
  private readonly listeners = new Set<(time: number, delta: number) => void>()

  resize(width: number, height: number, density: number) {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.density = density
    this.resized()
  }
  private resized() {
    const { canvas } = this.renderer ?? {}
    if (canvas && !this.worn) {
      canvas.width = Math.round(this.width * this.density)
      canvas.height = Math.round(this.height * this.density)
    }
    const { width, height } = this.room
    this.camera?.style.setProperty('--room-w', `${width.toFixed()}px`)
    this.camera?.style.setProperty('--room-h', `${height.toFixed()}px`)
    this.redraw()
  }

  watch(listener: (time: number, delta: number) => void) { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  redraw() { this.last = '' }

  look(yaw: number, pitch = this.toPitch) {
    this.toYaw += turn(this.toYaw, yaw)
    this.toPitch = clamp(pitch, -80 * RAD, 80 * RAD)
  }
  /* The whole place in darkness, until a pulse uncovers it. */
  conceal() { this.hidden = true; this.pulse = { origin: [0, 0, 0], startedAt: -1e9, reveal: false }; this.redraw() }
  scan(origin: Vec3 = [0, -.8, 0], reveal = false) {
    this.hidden = false
    this.pulse = { origin, startedAt: performance.now(), reveal: reveal && !this.reduced }
  }

  grab(drag: Drag, done?: () => void) {
    this.drag = drag
    const end = () => {
      this.drag = null
      for (const name of ['pointerup', 'pointercancel']) window.removeEventListener(name, end)
      done?.()
    }
    for (const name of ['pointerup', 'pointercancel']) window.addEventListener(name, end)
  }
  get dragging() { return this.drag !== null }

  /* The field of view is higher on a phone held upright, so that windows fit. */
  get fov() { return this.width < this.height ? 2 * Math.atan(Math.tan(FOV / 2) * 1.22) : FOV }
  /* On a phone the windows come closer, to be readable. */
  get near() { return this.width < this.height ? .7 : 1 }
  /* CSS pixels of a window that the view can show at its usual distance. */
  get room() {
    const k = 1.6 * this.near / this.focal / PIXEL
    return { width: this.width * k, height: this.height * k }
  }
  get focal() { return this.height / 2 / Math.tan(this.fov / 2) }

  private aim() {
    const { x, y } = this.pointer, right: Vec3 = [Math.cos(this.yaw), 0, Math.sin(this.yaw)], front = direction(this.yaw, this.pitch)
    const up: Vec3 = [-Math.sin(this.yaw) * Math.sin(this.pitch), Math.cos(this.pitch), Math.cos(this.yaw) * Math.sin(this.pitch)]
    const w = (x - .5) * this.width / this.focal, h = (.5 - y) * this.height / this.focal
    const moving = this.lean && !this.reduced && this.pointer.inside
    const target = moving ? add(scale(right, (x - .5) * .07), scale(up, (.5 - y) * .04)) : [0, 0, 0] as Vec3
    return { target, direction: normalize(add(front, add(scale(right, w), scale(up, h)))) }
  }

  scene(now: number): Scene {
    const age = (now - this.pulse.startedAt) / 1000, radius = age * (this.pulse.reveal ? 1.9 : 3.4) + age * age * .55
    const strength = this.reduced ? 0 : age < 6 ? clamp((6 - age) / 2.4, 0, 1) * clamp(1.35 - radius / 13, 0, 1) : 0
    return {
      holograms: this.holograms(), panels: [], beams: [], pulse: { origin: this.pulse.origin, radius, strength },
      uncovered: this.hidden ? -2 : this.pulse.reveal && age < 7 ? radius + .7 + Math.max(0, age - 3) ** 3 * 12 : 999, dim: this.dim, through: this.through,
    }
  }

  advance(now: number, delta: number) {
    if (!this.worn) {
      const { density } = this
      // A slow computer draws fewer pixels, not fewer pictures.
      this.slow = delta > .045 && delta < .4 ? this.slow + 1 : Math.max(0, this.slow - .5)
      if (this.slow > 25 && density > .6) { this.density = density * .8; this.slow = 0; this.resized() }
      if (this.drag && this.pointer.inside) {
        // Near the border, the view goes with what is being carried.
        const push = (v: number) => Math.sign(v) * Math.max(0, Math.abs(v) - .4) * 10
        this.look(this.toYaw + push(this.pointer.x - .5) * delta * 1.3, this.toPitch - push(this.pointer.y - .5) * delta * .7)
      }
      const k = this.reduced ? 1 : 1 - Math.exp(-delta * 13), slow = this.reduced ? 1 : 1 - Math.exp(-delta * 5)
      this.yaw += (this.toYaw - this.yaw) * k
      this.pitch += (this.toPitch - this.pitch) * k
      const aim = this.aim()
      this.eye = add(this.eye, scale(sub(aim.target, this.eye), slow))
      this.ray = { origin: this.eye, direction: aim.direction }
    }
    this.dim += (this.toDim - this.dim) * (1 - Math.exp(-delta * 3.2))
    this.drag?.(this.ray, delta)
    this.listeners.forEach(listener => listener(now, delta))
    this.anchors.forEach(anchor => {
      const { position, normal, pixel } = anchor.pose(delta)
      anchor.matrix = facing(position, normal, pixel)
    })
  }

  /* Frame of the screen of the computer. */
  frame(now: number, delta: number) {
    this.advance(now, delta)
    const view = viewOf(this.eye, this.yaw, this.pitch), { camera, host, renderer } = this
    if (!camera || !host) return
    const css = (m: Mat4, flip: 'view' | 'object') => `matrix3d(${Array.from(m, (v, i) => {
      const n = i >= 12 && i < 15 ? v * UNIT : v
      return ((flip === 'view' ? i % 4 === 1 : i >= 4 && i < 8) ? -n : n).toFixed(7)
    }).join(',')})`
    const w = this.width / 2, h = this.height / 2
    host.style.perspective = `${this.focal}px`
    camera.style.transform = `translateZ(${this.focal}px) ${css(view, 'view')} translate(${w}px, ${h}px)`
    this.anchors.forEach(({ element, matrix }) => {
      if (!matrix) return
      const scaled = new Float32Array(matrix)
      for (let i = 0; i < 8; i++) scaled[i] *= UNIT
      element.style.transform = `translate(-50%, -50%) ${css(scaled, 'object')}`
    })
    this.place(css)
    if (!renderer) return
    const scene = this.scene(now), still = scene.holograms.length === 0 && scene.pulse.strength === 0
    const mark = `${view.map(v => Math.round(v * 6000)).join()}|${this.dim.toFixed(3)}|${this.width}x${this.height}|${scene.uncovered.toFixed(1)}`
    // Nothing moves: the last picture is still good.
    if (still && mark === this.last && !this.through) return
    this.last = still ? mark : ''
    renderer.begin(null, this.through)
    renderer.draw(this.eyeOf(view, this.width * this.density, this.height * this.density), scene)
  }

  eyeOf(view: Mat4, width: number, height: number): Eye {
    return { view, projection: perspective(this.fov, width / height, .05, 200), viewport: [0, 0, Math.round(width), Math.round(height)] }
  }

  /* The ring of the pointer lies on whatever it finds. */
  private place(css: (m: Mat4, flip: 'object') => string) {
    const { ring } = this
    if (!ring) return
    const over = ring.dataset.over === 'world'
    ring.style.visibility = over ? 'visible' : 'hidden'
    if (!over) return
    const hit = this.shape.hit(this.ray), distance = Math.min(hit?.distance ?? 6, 9)
    const position = hit && hit.distance < 9 ? add(hit.position, scale(hit.normal, .01)) : along(this.ray, distance)
    const back = scale(this.ray.direction, -1), normal = hit && hit.distance < 9 ? hit.normal : back
    // On a grazing wall it would be a line.
    const tilt = normalize(add(normal, scale(back, clamp(.75 - dot(normal, back), .12, .7))))
    ring.style.transform = `translate(-50%, -50%) ${css(facing(position, tilt, distance / 1.6 * PIXEL * UNIT), 'object')}`
  }

  frontOf(distance: number, yaw = this.toYaw, pitch = this.toPitch): Vec3 { return scale(direction(yaw, pitch), distance) }
}

export const stage = new Stage()

/* A window and what stands out of it, in its own pixels. */
export function boundsOf(element: HTMLElement) {
  const { offsetWidth, offsetHeight } = element
  let left = 0, top = 0, right = offsetWidth, bottom = offsetHeight
  for (const child of element.children) {
    if (!(child instanceof HTMLElement) || child.offsetParent !== element) continue
    left = Math.min(left, child.offsetLeft)
    top = Math.min(top, child.offsetTop)
    right = Math.max(right, child.offsetLeft + child.offsetWidth)
    bottom = Math.max(bottom, child.offsetTop + child.offsetHeight)
  }
  return { left, top, width: right - left, height: bottom - top }
}
/* Matrix of a window as it is drawn, with its size in meters. */
export function panelMatrix({ matrix, element }: Anchor): Mat4 | null {
  if (!matrix) return null
  const { left, top, width, height } = boundsOf(element)
  const middle: Vec3 = [left + width / 2 - element.offsetWidth / 2, element.offsetHeight / 2 - top - height / 2, 0]
  return multiply(matrix, compose([1, 0, 0], [0, 1, 0], [0, 0, 1], middle, width, height, 1))
}

/* A pose that looks at the visitor. */
export const towards = (yaw: number, pitch: number, distance: number, size = 1) => {
  const position = scale(direction(yaw, pitch), distance * stage.near)
  return { position, normal: scale(normalize(position), -1), pixel: PIXEL * size }
}

/* Follows the head without being stuck to it: only when it is left behind. */
export function leash(state: { yaw: number; pitch: number }, slack: number, lower: number, delta: number, tight = false) {
  const away = turn(state.yaw, stage.yaw), k = 1 - Math.exp(-delta * 7)
  const over = Math.max(0, Math.abs(away) - slack) * Math.sign(away)
  state.yaw += (tight ? away : over) * k
  state.pitch += (clamp(stage.pitch + lower, -75 * RAD, 60 * RAD) - state.pitch) * k
}
