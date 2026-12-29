import { cross, normalize, sub, type Vec3 } from './math'

/* Holograms modelled here, from scratch: nothing is downloaded. */
export type HologramId = 'logo' | 'planet' | 'rocket' | 'balloon' | 'butterfly' | 'robot' | 'cactus' | 'turbo'
export const hologramIds: readonly HologramId[] = ['planet', 'rocket', 'balloon', 'butterfly', 'robot', 'cactus', 'turbo', 'logo']

/* How each part moves: spin turns around an axis, flap like a wing, bob floats. */
export interface Part {
  readonly name: string
  readonly data: Float32Array
  readonly spin?: { readonly axis: 'x' | 'y' | 'z'; readonly speed: number }
  readonly flap?: 1 | -1
  /* Where it waits when the model is taken apart, along x. */
  readonly apart?: Vec3
  readonly glass?: boolean
}
export interface Model {
  readonly parts: readonly Part[]
  readonly low: Vec3
  readonly high: Vec3
  /* Size in meters when it is placed. */
  readonly size: number
  readonly floats?: boolean
}

export const STRIDE = 13
interface Look { color: Vec3; rough?: number; metal?: number; emit?: number; alpha?: number }
type Warp = (p: Vec3) => Vec3

class Builder {
  readonly values: number[] = []

  triangle(a: Vec3, b: Vec3, c: Vec3, look: Look, normals?: readonly [Vec3, Vec3, Vec3]) {
    const flat = normalize(cross(sub(b, a), sub(c, a)))
    const { color, rough = .5, metal = 0, emit = 0, alpha = 1 } = look;
    [a, b, c].forEach((p, i) => this.values.push(...p, ...(normals?.[i] ?? flat), ...color, alpha, rough, metal, emit))
  }

  /* A surface over u and v, from 0 to 1. */
  surface(point: (u: number, v: number) => Vec3, nu: number, nv: number, look: Look | ((u: number, v: number) => Look), flip = false) {
    const normal = (u: number, v: number): Vec3 => {
      const e = .001
      const n = cross(sub(point(u + e, v), point(u - e, v)), sub(point(u, v + e), point(u, v - e)))
      const l = Math.hypot(...n)
      if (l < 1e-12) return normalize(cross(sub(point(u + e, v + .01), point(u - e, v + .01)), sub(point(u, v + .01 + e), point(u, v + .01 - e))))
      return normalize(n)
    }
    const sign = flip ? -1 : 1
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv] as const)
      const p = q.map(([u, v]) => point(u, v)), n = q.map(([u, v]) => normal(u, clampUnit(v)).map(k => k * sign) as unknown as Vec3)
      const l = typeof look === 'function' ? look((i + .5) / nu, (j + .5) / nv) : look
      const [x, y, z, w] = flip ? [0, 3, 2, 1] : [0, 1, 2, 3]
      this.triangle(p[x], p[y], p[z], l, [n[x], n[y], n[z]])
      this.triangle(p[x], p[z], p[w], l, [n[x], n[z], n[w]])
    }
    return this
  }

  /* Profile [radius, height] turned around the vertical axis. */
  lathe(profile: readonly (readonly [number, number])[], look: Look, warp: Warp = p => p, sides = 40) {
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, y0] = profile[k], [r1, y1] = profile[k + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / l, nr = (y1 - y0) / l
      const at = (i: number, r: number, y: number): Vec3 => { const a = i / sides * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r] }
      const facingOut = (i: number): Vec3 => { const a = i / sides * Math.PI * 2, o = warp([0, 0, 0]), n = warp([Math.cos(a) * nr, ny, Math.sin(a) * nr]); return normalize(sub(n, o)) }
      for (let i = 0; i < sides; i++) {
        const [a, b, c, d] = [at(i, r0, y0), at(i, r1, y1), at(i + 1, r1, y1), at(i + 1, r0, y0)].map(warp), n0 = facingOut(i), n1 = facingOut(i + 1)
        if (r1 > 1e-5) this.triangle(a, b, c, look, [n0, n0, n1])
        if (r0 > 1e-5) this.triangle(a, c, d, look, [n0, n1, n1])
      }
    }
    return this
  }

  ball(center: Vec3, r: number | Vec3, look: Look | ((u: number, v: number) => Look), n = 28) {
    const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r
    return this.surface((u, v) => {
      const a = u * Math.PI * 2, b = v * Math.PI
      return [center[0] + rx * Math.cos(a) * Math.sin(b), center[1] + ry * Math.cos(b), center[2] + rz * Math.sin(a) * Math.sin(b)]
    }, n, n / 2, look, false)
  }

  /* A box with soft edges. */
  box(center: Vec3, size: Vec3, look: Look, round = .02, warp: Warp = p => p) {
    const h = size.map(v => v / 2) as unknown as Vec3, r = Math.min(round, h[0], h[1], h[2]), n = 4
    const faces: readonly (readonly [number, number, number, number])[] = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]]
    for (const [a, b, c, side] of faces) {
      const steps = (k: number) => [-h[k], -h[k] + r * .4, -h[k] + r, h[k] - r, h[k] - r * .4, h[k]]
      const make = (x: number, y: number) => {
        const p = [0, 0, 0]; p[a] = x; p[b] = y; p[c] = h[c] * side
        const inner = p.map((v, i) => Math.max(-h[i] + r, Math.min(h[i] - r, v)))
        const normal = normalize(sub(p as unknown as Vec3, inner as unknown as Vec3))
        const at = warp(inner.map((v, i) => v + normal[i] * r + center[i]) as unknown as Vec3), o = warp([0, 0, 0])
        return { at, normal: normalize(sub(warp(normal), o)) }
      }
      const xs = steps(a), ys = steps(b)
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const q = [make(xs[i], ys[j]), make(xs[i + 1], ys[j]), make(xs[i + 1], ys[j + 1]), make(xs[i], ys[j + 1])]
        const [x, y, z, w] = side > 0 ? [0, 1, 2, 3] : [0, 3, 2, 1]
        this.triangle(q[x].at, q[y].at, q[z].at, look, [q[x].normal, q[y].normal, q[z].normal])
        this.triangle(q[x].at, q[z].at, q[w].at, look, [q[x].normal, q[z].normal, q[w].normal])
      }
    }
    return this
  }

  /* A tube that follows a path and changes its radius. */
  tube(path: (t: number) => Vec3, radius: (t: number) => number, look: Look, along = 32, around = 16) {
    return this.surface((u, v) => {
      const t = u, p = path(t), d = normalize(sub(path(t + .002), path(t - .002)))
      const side = normalize(cross(Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0], d)), up = cross(d, side), a = -v * Math.PI * 2, r = radius(t)
      return [0, 1, 2].map(i => p[i] + (side[i] * Math.cos(a) + up[i] * Math.sin(a)) * r) as unknown as Vec3
    }, along, around, look)
  }

  done(name: string, extra: Partial<Part> = {}): Part { return { name, data: new Float32Array(this.values), ...extra } }
}
const clampUnit = (v: number) => Math.max(0, Math.min(1, v))
const part = (name: string, build: (b: Builder) => void, extra?: Partial<Part>) => { const b = new Builder(); build(b); return b.done(name, extra) }
/* Turns something that was made standing so that it lies along x. */
const lying: Warp = ([x, y, z]) => [y, -x, z]

const steel: Look = { color: [.78, .8, .84], metal: 1, rough: .26 }
const iron: Look = { color: [.42, .43, .46], metal: 1, rough: .5 }
const cast: Look = { color: [.62, .62, .6], metal: .65, rough: .58 }
const gold: Look = { color: [1, .72, .32], metal: 1, rough: .28 }
const white: Look = { color: [.92, .93, .95], rough: .3 }

/* Blades of a wheel that turns around x. */
function wheel(b: Builder, look: Look, hub: Look, blades: number, radius: number, depth: number) {
  b.lathe([[0, depth * .62], [.016, depth * .6], [.03, depth * .3], [.05, -depth * .1], [radius * .98, -depth * .42], [radius * .98, -depth * .5], [0, -depth * .5]], hub, lying)
  for (let i = 0; i < blades; i++) {
    const base = i / blades * Math.PI * 2, long = i % 2 === 0
    const at = (u: number, v: number, off: number): Vec3 => {
      const inner = .024 + u * u * (radius - .03), outer = Math.min(radius, radius * .66 + u * radius * .42), r = inner + (outer - inner) * v
      const x = depth * (.52 - u * .94) - v * u * .004, a = base + (1 - u) ** 2 * .95 + off
      return [x, Math.cos(a) * r, Math.sin(a) * r]
    }
    const from = long ? 0 : .3
    for (const side of [1, -1]) b.surface((u, v) => at(from + u * (1 - from), v, side * .022), 12, 5, look, side < 0)
    b.surface((u, v) => at(from + u * (1 - from), 1, .022 - v * .044), 12, 1, look)
  }
}

function turbo(): Model {
  const nut = (b: Builder, x: number, r: number, w: number) => {
    for (let i = 0; i < 6; i++) {
      const p = (k: number, s: number, q = r): Vec3 => { const a = k / 6 * Math.PI * 2; return [x + s * w / 2, Math.cos(a) * q, Math.sin(a) * q] }
      const [a, c] = [i, i + 1]
      b.triangle(p(a, -1), p(a, 1), p(c, 1), steel); b.triangle(p(a, -1), p(c, 1), p(c, -1), steel)
      for (const s of [-1, 1]) { const q = [p(a, s), p(c, s), p(c, s, r * .5), p(a, s, r * .5)]; if (s > 0) q.reverse(); b.triangle(q[0], q[1], q[2], steel); b.triangle(q[0], q[2], q[3], steel) }
    }
  }
  /* The spiral that collects the air. */
  const volute = (b: Builder, x: number, size: number, look: Look, mirror: number) => {
    const angle = (t: number) => t * Math.PI * 1.94 + .3
    b.tube(t => { const a = angle(t), r = size * (.98 + .2 * t); return [x, Math.cos(a) * r, Math.sin(a) * r * mirror] }, t => size * (.13 + .3 * t), look, 72, 22)
    const a = angle(1), r = size * 1.18, d: Vec3 = [0, -Math.sin(a), Math.cos(a) * mirror], from: Vec3 = [x, Math.cos(a) * r, Math.sin(a) * r * mirror]
    b.tube(t => [from[0], from[1] + d[1] * t * size * 1.05, from[2] + d[2] * t * size * 1.05], t => size * (.43 + .03 * t + (t > .86 ? .09 : 0)), look, 14, 26)
    b.tube(t => [from[0], from[1] + d[1] * (.35 + t * .7) * size, from[2] + d[2] * (.35 + t * .7) * size], t => size * (.36 + t * 0), { ...look, rough: .8, color: [.16, .16, .17] }, 4, 26)
  }
  const parts = [
    part('housing', b => {
      b.lathe([[.045, -.075], [.088, -.072], [.09, -.05], [.062, -.035], [.056, .03], [.09, .045], [.09, .066], [.045, .07]], iron, lying)
      b.tube(t => [0, .05 + t * .06, 0], t => .018 + (t > .75 ? .008 : 0), gold, 10, 18); b.tube(t => [0, -.05 - t * .06, 0], t => .023 + (t > .75 ? .008 : 0), iron, 10, 18)
    }, { apart: [0, 0, 0] }),
    part('turbine-housing', b => {
      volute(b, -.115, .135, { color: [.44, .4, .37], metal: .7, rough: .62 }, 1)
      b.lathe([[.066, -.06], [.074, -.075], [.074, -.16], [.092, -.162], [.092, -.18], [.066, -.18], [.062, -.08]], { color: [.44, .4, .37], metal: .7, rough: .62 }, p => { const q = lying(p); return [q[0] - .03, q[1], q[2]] })
    }, { apart: [-.42, 0, 0] }),
    part('shaft', b => { b.lathe([[0, -.115], [.0105, -.113], [.0105, .06], [.0075, .064], [.0075, .17], [0, .171]], steel, lying, 24); wheelAt(b, -.112, { color: [.55, .47, .42], metal: 1, rough: .42 }) }, { apart: [-.2, 0, 0] }),
    part('bearing', b => b.lathe([[.0125, .03], [.034, .03], [.034, .048], [.0125, .048], [.0125, .03]], gold, lying), { apart: [.13, 0, 0] }),
    part('compressor', b => {
      const inner = new Builder(); wheel(inner, { color: [.3, .5, 1], metal: .85, rough: .22 }, { color: [.24, .42, .95], metal: .9, rough: .2 }, 14, .094, .08); shift(inner, .112); for (const value of inner.values) b.values.push(value)
    }, { apart: [.29, 0, 0] }),
    part('nut', b => nut(b, .165, .0155, .016), { apart: [.42, 0, 0] }),
    part('compressor-housing', b => {
      volute(b, .1, .142, cast, -1)
      b.lathe([[.1, .1], [.082, .13], [.08, .185], [.096, .188], [.096, .206], [.072, .206], [.07, .19], [.074, .13]], cast, lying)
    }, { apart: [.68, 0, 0] }),
  ]
  return { parts, low: [-.24, -.26, -.26], high: [.24, .26, .26], size: 1 }
}
function wheelAt(b: Builder, x: number, look: Look) {
  const inner = new Builder(); wheel(inner, look, look, 10, .078, .06)
  /* The turbine looks the other way. */
  for (let i = 0; i < inner.values.length; i += STRIDE) { inner.values[i] = x - inner.values[i]; inner.values[i + 3] *= -1; inner.values[i + 2] *= -1; inner.values[i + 5] *= -1 }
  for (const value of inner.values) b.values.push(value)
}
function shift(b: Builder, x: number) { for (let i = 0; i < b.values.length; i += STRIDE) b.values[i] += x }

const noise = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }

const makers: Record<HologramId, () => Model> = {
  turbo,
  logo: () => ({
    parts: [part('logo', b => { for (const x of [-1, 1]) for (const y of [-1, 1]) b.box([x * .106, y * .106 + .22, 0], [.2, .2, .035], { color: x < 0 ? (y > 0 ? [.1, .55, 1] : [.05, .42, .95]) : (y > 0 ? [.22, .68, 1] : [.12, .52, 1]), rough: .08, metal: .1, emit: .4, alpha: .92 }, .006) }, { spin: { axis: 'y', speed: .5 } })],
    low: [-.21, 0, -.21], high: [.21, .44, .21], size: 1, floats: true,
  }),
  planet: () => ({
    parts: [
      part('globe', b => b.ball([0, .3, 0], .2, (u, v) => {
        const band = Math.sin(v * 34 + Math.sin(u * 19) * .7) * .5 + .5, storm = Math.hypot((u - .3) * 5, (v - .62) * 9) < .32
        return { color: storm ? [.86, .3, .16] : [.93 - band * .22, .7 - band * .24, .44 - band * .1], rough: .75 }
      }, 72), { spin: { axis: 'y', speed: .22 } }),
      part('rings', b => { for (const flip of [false, true]) b.surface((u, v) => { const a = u * Math.PI * 2, r = .26 + v * .17; return [Math.cos(a) * r, .3 + Math.sin(a) * r * .24, Math.sin(a) * r] }, 90, 14, (_, v) => ({ color: [.9, .8 - v * .1, .62], rough: .9, alpha: v > .55 && v < .63 ? .08 : .45 + .5 * noise(Math.round(v * 14), 3) }), flip) }, { glass: true }),
      part('moon', b => b.ball([.5, .42, 0], .032, { color: [.72, .73, .78], rough: .95 }, 20), { spin: { axis: 'y', speed: .5 } }),
    ], low: [-.44, .08, -.44], high: [.44, .52, .44], size: 1, floats: true,
  }),
  rocket: () => ({
    parts: [
      part('body', b => {
        b.lathe([[.052, .1], [.082, .16], [.092, .26], [.086, .38], [.066, .48]], white); b.lathe([[.066, .48], [.044, .55], [.02, .595], [0, .61]], { color: [.9, .16, .16], rough: .3 }); b.lathe([[.093, .245], [.0955, .252], [.0955, .268], [.093, .275]], { color: [.9, .16, .16], rough: .3 })
        b.lathe([[.034, .1], [.05, .062], [.058, .05], [.03, .07]], iron); b.box([0, .36, .078], [.062, .062, .03], steel, .03); b.ball([0, .36, .085], [.024, .024, .014], { color: [.1, .5, .95], rough: .05, emit: .5 })
        for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a); b.surface((u, v) => { const r = .07 + u * .12, y = .23 - u * .15 - v * (.13 - u * .02) + (1 - u) * .02; return [c * r, y, s * r] }, 6, 5, { color: [.9, .16, .16], rough: .3 }); b.surface((u, v) => { const r = .07 + u * .12, y = .23 - u * .15 - v * (.13 - u * .02) + (1 - u) * .02; return [c * r - s * .012, y, s * r + c * .012] }, 6, 5, { color: [.78, .1, .12], rough: .3 }, true) }
      }),
      part('flame', b => { b.lathe([[0, -.09], [.02, -.03], [.036, .02], [.03, .06], [0, .07]], { color: [1, .5, .1], emit: 2.2, alpha: .75 }); b.lathe([[0, -.03], [.012, .01], [.02, .04], [0, .065]], { color: [1, .9, .6], emit: 3 }) }, { glass: true, spin: { axis: 'y', speed: 9 } }),
    ], low: [-.19, -.09, -.19], high: [.19, .61, .19], size: 1, floats: true,
  }),
  balloon: () => ({
    parts: [part('balloon', b => {
      const colors: Vec3[] = [[.93, .23, .2], [.98, .66, .12], [.16, .62, .86], [.95, .95, .95]]
      b.surface((u, v) => { const a = u * Math.PI * 2, t = v, r = .215 * Math.sin(Math.PI * Math.min(1, t * .94 + .001)) ** .82 * (1 - .28 * Math.max(0, t - .5)), gore = 1 + .02 * Math.abs(Math.sin(u * Math.PI * 16)); return [Math.cos(a) * r * gore, .66 - t * .43, Math.sin(a) * r * gore] }, 96, 26, u => ({ color: colors[Math.floor(u * 16) % 4], rough: .62 }))
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.tube(t => [Math.cos(a) * (.058 - t * .02), .24 - t * .15, Math.sin(a) * (.058 - t * .02)], () => .0014, iron, 2, 6) }
      b.box([0, .06, 0], [.09, .07, .09], { color: [.5, .31, .15], rough: .9 }, .014); b.box([0, .097, 0], [.098, .012, .098], { color: [.32, .18, .09], rough: .8 }, .006); b.ball([0, .14, 0], [.008, .02, .008], { color: [1, .6, .15], emit: 3 }, 12)
    })], low: [-.22, .02, -.22], high: [.22, .67, .22], size: 1.15, floats: true,
  }),
  butterfly: () => {
    const wing = (side: 1 | -1) => part('wing', b => {
      for (const flip of [false, true]) {
        const shape = (top: boolean) => (u: number, v: number): Vec3 => { const a = (top ? 1.42 : -.1) - u * (top ? 1.3 : 1.15), l = (top ? .23 : .165) * Math.sin(Math.min(1, u * 1.05 + .1) * Math.PI) ** .4, r = .008 + v * l; return [side * Math.cos(a) * r, .2 + r * .1, -Math.sin(a) * r] }
        for (const top of [true, false]) b.surface(shape(top), 26, 12, (u, v) => { const edge = v > .84 || u < .05 || u > .95, vein = Math.abs(Math.sin(u * 19)) < .14 && v > .25, dotted = v > .87 && noise(Math.floor(u * 13), 5) > .55; return { color: dotted ? [1, .95, .8] : edge || vein ? [.03, .02, .05] : [.05 + v * .1, .35 + v * .35, .98], rough: .28, metal: edge ? 0 : .35, emit: edge ? 0 : .18 } }, flip !== (side < 0))
      }
    }, { flap: side })
    return { parts: [part('body', b => { b.tube(t => [0, .2 + Math.sin(t * 3) * .006, -.06 + t * .15], t => .0105 * Math.sin((t * .9 + .07) * Math.PI) ** .5 + .001, { color: [.07, .05, .08], rough: .8 }, 16, 10); for (const s of [-1, 1]) b.tube(t => [s * t * .03, .205 + t * .035, -.058 - t * .055], t => t > .9 ? .0028 : .0011, { color: [.07, .05, .08], rough: .8 }, 10, 6) }), wing(1), wing(-1)], low: [-.23, .1, -.24], high: [.23, .32, .16], size: 1, floats: true }
  },
  robot: () => ({
    parts: [
      part('body', b => {
        const teal: Look = { color: [.08, .52, .62], rough: .28 }, dark: Look = { color: [.05, .06, .09], rough: .2 }
        b.box([0, .22, 0], [.19, .17, .14], teal, .05); b.box([0, .235, .069], [.1, .07, .014], dark, .012); for (let i = 0; i < 3; i++) b.ball([-.03 + i * .03, .235, .078], .0085, { color: ([[.2, 1, .5], [1, .8, .2], [1, .3, .3]] as Vec3[])[i], emit: 1.4 }, 12)
        for (const s of [-1, 1]) { b.lathe([[0, .13], [.03, .13], [.03, .05], [0, .05]], iron, p => [p[0] + s * .05, p[1], p[2]], 20); b.box([s * .05, .025, .014], [.07, .05, .11], teal, .022); b.ball([s * .108, .27, 0], .027, iron, 18); b.tube(t => [s * (.115 + Math.sin(t * 2) * .025), .265 - t * .11, t * t * .05], () => .0165, iron, 12, 12); b.ball([s * .138, .148, .052], .027, teal, 18) }
        b.lathe([[.026, .3], [.026, .33]], iron)
      }),
      part('head', b => {
        const teal: Look = { color: [.1, .6, .7], rough: .25 }
        b.box([0, .4, 0], [.23, .15, .16], teal, .055); b.box([0, .4, .066], [.18, .095, .04], { color: [.02, .03, .05], rough: .08 }, .02); for (const s of [-1, 1]) { b.ball([s * .042, .405, .086], [.017, .023, .006], { color: [.3, .9, 1], emit: 2.4 }, 18); b.lathe([[0, .015], [.028, .015], [.028, -.012], [0, -.012]], iron, p => [s * (.12 + p[1] * .8), .4 + p[0], p[2]], 24) }
        b.tube(t => [0, .47 + t * .055, 0], () => .004, iron, 3, 8); b.ball([0, .535, 0], .0135, { color: [1, .42, .2], emit: 1.7 }, 14)
      }, { spin: { axis: 'y', speed: 0 } }),
    ], low: [-.17, 0, -.1], high: [.17, .55, .12], size: 1,
  }),
  cactus: () => ({
    parts: [part('cactus', b => {
      const green: Look = { color: [.12, .42, .2], rough: .6 }, limb = (path: (t: number) => Vec3, r: number) => b.surface((u, v) => {
        const p = path(u), d = normalize(sub(path(u + .002), path(u - .002))), side = normalize(cross(Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0], d)), up = cross(d, side), a = -v * Math.PI * 2, k = r * (1 + .1 * Math.sin(v * Math.PI * 22)) * Math.min(1, Math.sqrt(Math.max(0, 1 - ((u - .88) / .12) ** 2 * (u > .88 ? 1 : 0))))
        return [0, 1, 2].map(i => p[i] + (side[i] * Math.cos(a) + up[i] * Math.sin(a)) * k) as unknown as Vec3
      }, 40, 44, green)
      limb(t => [0, .1 + t * .4, 0], .056); limb(t => [.03 + Math.min(1, t * 2.4) * .1, .25 + Math.max(0, t - .3) ** 1.1 * .25, 0], .031); limb(t => [-.03 - Math.min(1, t * 2.4) * .09, .2 + Math.max(0, t - .32) ** 1.1 * .2, .01], .027)
      b.lathe([[0, 0], [.066, 0], [.084, .1], [.092, .1], [.094, .125], [.08, .125], [.078, .108], [0, .108]], { color: [.72, .34, .2], rough: .85 }); b.lathe([[0, .11], [.078, .108]], { color: [.24, .15, .1], rough: 1 })
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; b.ball([Math.cos(a) * .017, .505, Math.sin(a) * .017], [.014, .007, .014], { color: [1, .32, .55], rough: .5 }, 10) }
      b.ball([0, .51, 0], .009, { color: [1, .85, .3], rough: .5 }, 10)
    })], low: [-.17, 0, -.1], high: [.17, .53, .1], size: 1,
  }),
}

const made = new Map<HologramId, Model>()
export function modelOf(id: HologramId): Model {
  const known = made.get(id)
  if (known) return known
  const model = makers[id]()
  made.set(id, model)
  return model
}
