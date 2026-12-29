/* Small vector algebra of the world of Oasis. Meters, right-handed: x to the
   right, y up, and the visitor looks towards -z. Matrices are column-major. */
export type Vec3 = readonly [x: number, y: number, z: number]
export type Mat4 = Float32Array

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec3, b: Vec3): Vec3 =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const length = (a: Vec3) => Math.hypot(a[0], a[1], a[2])
export const normalize = (a: Vec3): Vec3 => scale(a, 1 / (length(a) || 1))
export const mix = (a: Vec3, b: Vec3, k: number): Vec3 =>
  [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
export const RAD = Math.PI / 180

export const direction = (yaw: number, pitch: number): Vec3 =>
  [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]
export const anglesOf = (v: Vec3) => {
  const n = normalize(v)
  return { yaw: Math.atan2(n[0], -n[2]), pitch: Math.asin(clamp(n[1], -1, 1)) }
}
/* Shortest way from one angle to another. */
export const turn = (from: number, to: number) => {
  const d = (to - from) % (Math.PI * 2)
  return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d
}

export function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  }
  return out
}

export const compose = (x: Vec3, y: Vec3, z: Vec3, p: Vec3, sx = 1, sy = sx, sz = sx): Mat4 => new Float32Array([
  x[0] * sx, x[1] * sx, x[2] * sx, 0, y[0] * sy, y[1] * sy, y[2] * sy, 0, z[0] * sz, z[1] * sz, z[2] * sz, 0, p[0], p[1], p[2], 1,
])

/* An object at p, turned around the vertical axis. */
export const placed = (p: Vec3, yaw: number, size: number): Mat4 =>
  compose([Math.cos(yaw), 0, -Math.sin(yaw)], [0, 1, 0], [Math.sin(yaw), 0, Math.cos(yaw)], p, size)

/* A surface at p that looks along n. */
export function facing(p: Vec3, n: Vec3, sx = 1, sy = sx): Mat4 {
  const z = normalize(n)
  const x = normalize(cross(Math.abs(z[1]) > .98 ? [0, 0, -1] : [0, 1, 0], z))
  return compose(x, cross(z, x), z, p, sx, sy, 1)
}

export function viewOf(eye: Vec3, yaw: number, pitch: number): Mat4 {
  const back = scale(direction(yaw, pitch), -1)
  const right: Vec3 = [Math.cos(yaw), 0, Math.sin(yaw)]
  const up = cross(back, right)
  return new Float32Array([
    right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0,
    -dot(right, eye), -dot(up, eye), -dot(back, eye), 1,
  ])
}

export function perspective(fov: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fov / 2)
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0])
}

/* Point in the space of the object, for a matrix with any uniform scale. */
export function toLocal(m: Mat4, p: Vec3, isDirection = false): Vec3 {
  const d: Vec3 = isDirection ? p : [p[0] - m[12], p[1] - m[13], p[2] - m[14]]
  const axis = (i: number) => {
    const v: Vec3 = [m[i], m[i + 1], m[i + 2]]
    return dot(v, d) / dot(v, v)
  }
  return [axis(0), axis(4), axis(8)]
}

export interface Ray { readonly origin: Vec3; readonly direction: Vec3 }
export const along = (ray: Ray, distance: number) => add(ray.origin, scale(ray.direction, distance))

/* Distance to a box centred on the origin of its matrix, or null. */
export function hitBox(ray: Ray, m: Mat4, low: Vec3, high: Vec3): number | null {
  const o = toLocal(m, ray.origin), d = toLocal(m, ray.direction, true)
  let near = -Infinity, far = Infinity
  for (let i = 0; i < 3; i++) {
    const a = (low[i] - o[i]) / d[i], b = (high[i] - o[i]) / d[i]
    near = Math.max(near, Math.min(a, b))
    far = Math.min(far, Math.max(a, b))
  }
  return far >= Math.max(near, 0) ? Math.max(near, 0) : null
}

/* Where the ray crosses a rectangle of w x h meters: from 0 to 1, from the top left. */
export function hitPlane(ray: Ray, m: Mat4, w: number, h: number): { distance: number; u: number; v: number } | null {
  const n: Vec3 = [m[8], m[9], m[10]], k = dot(n, ray.direction)
  if (k > -1e-4) return null
  const distance = dot(n, sub([m[12], m[13], m[14]], ray.origin)) / k
  if (distance <= 0) return null
  const d = sub(along(ray, distance), [m[12], m[13], m[14]])
  const u = dot(d, normalize([m[0], m[1], m[2]])) / w + .5
  const v = .5 - dot(d, normalize([m[4], m[5], m[6]])) / h
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { distance, u, v } : null
}
