import { add, along, anglesOf, clamp, cross, direction, dot, length, normalize, scale, sub, type Ray, type Vec3 } from './math'

export const DEPTH_WIDTH = 1024
export const DEPTH_HEIGHT = 512
const FAR = 90

/* What the headset knows about the shape of a place: how far its surfaces are
   from the point where the visitor stands. */
export class PlaceShape {
  readonly distances: Float32Array

  constructor(distances: Float32Array) { this.distances = distances }

  /* Each picture keeps a quarter of the inverse of the distance in 12 bits. */
  static async load(source: string): Promise<PlaceShape> {
    const blob = await (await fetch(source)).blob()
    const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
    const canvas = new OffscreenCanvas(DEPTH_WIDTH, DEPTH_HEIGHT)
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('No 2D canvas')
    context.drawImage(bitmap, 0, 0)
    bitmap.close()
    const { data } = context.getImageData(0, 0, DEPTH_WIDTH, DEPTH_HEIGHT)
    const distances = new Float32Array(DEPTH_WIDTH * DEPTH_HEIGHT)
    for (let i = 0; i < distances.length; i++) {
      const value = (data[i * 4] << 4 | data[i * 4 + 1] >> 4) / 4095
      distances[i] = value > 0 ? Math.min(FAR, .25 / value) : FAR
    }
    return new PlaceShape(distances)
  }

  static open(): PlaceShape { return new PlaceShape(new Float32Array(DEPTH_WIDTH * DEPTH_HEIGHT).fill(FAR)) }

  at(dir: Vec3): number {
    const { yaw, pitch } = anglesOf(dir)
    const x = Math.floor((yaw / (Math.PI * 2) + .5) * DEPTH_WIDTH) & (DEPTH_WIDTH - 1)
    const y = clamp(Math.floor((.5 - pitch / Math.PI) * DEPTH_HEIGHT), 0, DEPTH_HEIGHT - 1)
    return this.distances[y * DEPTH_WIDTH + x]
  }

  private point(yaw: number, pitch: number): Vec3 {
    const dir = direction(yaw, pitch)
    return scale(dir, this.at(dir))
  }

  /* First surface that a ray finds. From the eyes it is a look-up; from a hand
     the ray walks until it goes behind a surface. */
  hit(ray: Ray): { position: Vec3; normal: Vec3; distance: number } | null {
    let distance: number
    if (length(ray.origin) < .02) distance = this.at(ray.direction)
    else {
      distance = FAR
      for (let t = .1; t < 14; t += .03 + t * .012) {
        const p = along(ray, t)
        if (length(p) >= this.at(p)) { distance = t; break }
      }
    }
    if (distance > 30) return null
    const position = along(ray, distance)
    const { yaw, pitch } = anglesOf(position)
    const e = .012
    const a = sub(this.point(yaw + e, pitch), this.point(yaw - e, pitch))
    const b = sub(this.point(yaw, pitch + e), this.point(yaw, pitch - e))
    let normal = normalize(cross(a, b))
    if (dot(normal, ray.direction) > 0) normal = scale(normal, -1)
    return { position, normal, distance }
  }

  /* Support under a point: a table or the floor. */
  floorUnder(p: Vec3): Vec3 {
    for (let y = p[1]; y > -3; y -= .015) {
      const q: Vec3 = [p[0], y, p[2]]
      if (length(q) >= this.at(q) - .01) return add(q, [0, .01, 0])
    }
    return [p[0], -1.6, p[2]]
  }
}
