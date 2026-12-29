import { guideParts, useOasisStore, type PlacedHologram } from '../core/oasis.store'
import { placeLight } from '../core/oasis.assets'
import { play } from '../core/sounds'
import { add, along, anglesOf, clamp, hitBox, multiply, compose, placed, scale, type Mat4, type Ray, type Vec3 } from './math'
import { modelOf, type HologramId } from './models'
import type { ShownHologram } from './renderer'
import { stage } from './stage'

const ease = (k: number) => 1 - (1 - clamp(k, 0, 1)) ** 3
const shadows = new WeakMap<PlacedHologram, Vec3>()

function matrixOf(item: PlacedHologram, now: number): Mat4 {
  const model = modelOf(item.model), age = (now - item.bornAt) / 1000, grown = Math.max(.001, ease(age / .5))
  const lift = model.floats && !stage.reduced ? Math.sin(now / 1100 + item.id) * .018 : 0
  return placed(add(item.position, [0, lift, 0]), item.yaw, item.size * model.size * grown)
}

/* THE MACHINE OF THE GUIDES */
const travelled = new Map<string, number>()
const GUIDE_SIZE = 1.12
export function guideMatrix(): Mat4 {
  const { table } = placeLight[useOasisStore.getState().space]
  return placed([table[0], table[1] + .315 * GUIDE_SIZE, table[2]], -.32, GUIDE_SIZE)
}
const covers = (part: string) => part === 'turbine-housing' || part === 'compressor-housing'

function machine(now: number, delta: number): ShownHologram[] {
  const { guide } = useOasisStore.getState()
  if (!guide) { travelled.clear(); return [] }
  const matrix = guideMatrix(), complete = guide.placed >= guideParts.length
  for (const [index, name] of guideParts.entries()) {
    const target = index < guide.placed ? 0 : 1, known = travelled.get(name) ?? 1
    travelled.set(name, stage.reduced ? target : known + (target - known) * (1 - Math.exp(-delta * 4.5)))
  }
  const apart = (name: string) => travelled.get(name) ?? 0
  const speed = complete && !stage.reduced ? now / 1000 * 14 : 0
  const turned = (name: string) => ['shaft', 'compressor', 'nut'].includes(name) ? speed : 0
  const current = guideParts[guide.placed], glow = .55 + .35 * Math.sin(now / 260)
  const { table } = placeLight[useOasisStore.getState().space]
  const shown: ShownHologram[] = [{
    model: 'turbo', matrix, time: 0, apart, turned, shadow: [table[0], table[1] + .004, table[2]],
    tint: name => name === current ? { color: [.2, .55, 1], strength: glow } : null, only: name => !(complete && covers(name)),
  }]
  if (current) shown.push({ model: 'turbo', matrix, time: 0, ghost: true, only: name => name === current })
  if (complete) shown.push({ model: 'turbo', matrix, time: 0, ghost: true, only: covers })
  return shown
}
export function touchesGuidePart(ray: Ray): boolean {
  const { guide } = useOasisStore.getState(), name = guide && guideParts[guide.placed]
  if (!name) return false
  const part = modelOf('turbo').parts.find(item => item.name === name), k = travelled.get(name) ?? 1
  const away = scale(part?.apart ?? [0, 0, 0], k), matrix = multiply(guideMatrix(), compose([1, 0, 0], [0, 1, 0], [0, 0, 1], away))
  return hitBox(ray, matrix, name === 'turbine-housing' ? [-.24, -.24, -.24] : [-.06, -.13, -.13], name === 'compressor-housing' ? [.22, .26, .26] : [.2, .13, .13]) !== null
}
export function placeGuidePart() {
  const { guide, set } = useOasisStore.getState()
  if (!guide || guide.placed >= guideParts.length) return
  const next = guide.placed + 1
  set({ guide: { ...guide, placed: next } })
  play(next === guideParts.length ? 'done' : 'place', placeLight[useOasisStore.getState().space].table)
}

/* EVERYTHING THAT IS SHOWN */
let last = 0
export function shownHolograms(): readonly ShownHologram[] {
  const now = performance.now(), delta = Math.min(.1, (now - last) / 1000), { holograms, selected } = useOasisStore.getState()
  last = now
  if (!stage.free) return []
  return [...machine(now, delta), ...holograms.map(item => {
    let shadow = shadows.get(item)
    if (!shadow) shadows.set(item, shadow = stage.shape.floorUnder(add(item.position, [0, .04, 0])))
    return { model: item.model, matrix: matrixOf(item, now), time: stage.reduced ? 0 : now / 1000, shadow, framed: item.id === selected }
  })]
}

export function hologramUnder(ray: Ray): { readonly item: PlacedHologram; readonly distance: number } | null {
  const now = performance.now()
  let best: { item: PlacedHologram; distance: number } | null = null
  for (const item of useOasisStore.getState().holograms) {
    const { low, high } = modelOf(item.model), distance = hitBox(ray, matrixOf(item, now), low, high)
    if (distance !== null && (!best || distance < best.distance)) best = { item, distance }
  }
  return best
}

/* Where a hologram stays when the ray leaves it: on a table, on the floor, or
   floating before a wall. */
export function restingPlace(ray: Ray, model: HologramId, size: number): Vec3 {
  const hit = stage.shape.hit(ray), { high, floats, size: own } = modelOf(model), reach = high[0] * size * own
  if (hit && hit.distance < 4.6 && hit.normal[1] > .72) return add(hit.position, [0, floats ? .06 : .004, 0])
  const distance = clamp((hit?.distance ?? 2.4) - reach - .12, .7, 2.4), point = along(ray, distance)
  return floats ? point : stage.shape.floorUnder(point)
}

export function summon(model: HologramId) {
  const { yaw } = stage, size = model === 'cactus' || model === 'rocket' ? 1.1 : 1
  const { holograms, addHologram } = useOasisStore.getState()
  // Each one to a side of the last, so that they do not pile up.
  const side = yaw + [0, .42, -.42, .8, -.8, 1.2, -1.2][holograms.length % 7]
  const dir = stage.frontOf(1, side, -.42), position = restingPlace({ origin: [0, 0, 0], direction: dir }, model, size)
  addHologram(model, position, -anglesOf(position).yaw, size)
  play('place', position)
  stage.look(anglesOf(position).yaw * .5 + yaw * .5, -.2)
}

/* A press on the world, from a pointer or from a hand. It tells whether it
   found something. */
export function pressWorld(): boolean {
  if (!stage.free) return false
  const { set, changeHologram } = useOasisStore.getState()
  if (touchesGuidePart(stage.ray)) { placeGuidePart(); return true }
  const found = hologramUnder(stage.ray)
  if (!found) return false
  const { id, model, size } = found.item
  set({ selected: id })
  play('tap', found.item.position)
  let moved = false
  const start = stage.ray.direction
  stage.grab(ray => {
    // A simple press only chooses it.
    if (!moved && Math.hypot(...ray.direction.map((v, i) => v - start[i])) < .012) return
    moved = true
    changeHologram(id, { position: restingPlace(ray, model, size) })
  }, () => { if (moved) play('place', stage.ray.direction) })
  return true
}
