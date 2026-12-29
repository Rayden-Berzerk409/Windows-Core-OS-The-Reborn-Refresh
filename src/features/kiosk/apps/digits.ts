import model from './digits.model.json'

/* A small convolutional network that recognizes one digit, inspired by the
   MNIST sample of Windows 10 IoT Core. It was trained for this project with
   digits drawn by code: it contains no image of the MNIST collection. */

export const SIDE = 28
const [FIRST, SECOND] = model.shape

function unpack({ scale, data }: { scale: number; data: string }): Float32Array {
  const text = atob(data)
  return Float32Array.from(text, letter => (letter.charCodeAt(0) << 24 >> 24) * scale)
}

const weights = {
  c1: unpack(model.c1), b1: unpack(model.b1), c2: unpack(model.c2),
  b2: unpack(model.b2), w: unpack(model.w), b: unpack(model.b),
}

export interface Recognition {
  readonly digit: number
  readonly scores: readonly number[]
  /* What the first layer sees: ten images of 14 x 14. */
  readonly features: readonly Float32Array[]
}

export function recognize(input: Float32Array): Recognition {
  const one = new Float32Array(FIRST * 196)
  for (let a = 0; a < FIRST; a++) for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
    let sum = weights.b1[a]
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const v = 2 * y + i - 2
      const u = 2 * x + j - 2
      if (v >= 0 && v < SIDE && u >= 0 && u < SIDE) sum += weights.c1[a * 25 + i * 5 + j] * input[v * SIDE + u]
    }
    one[a * 196 + y * 14 + x] = Math.max(0, sum)
  }

  const two = new Float32Array(SECOND * 49)
  for (let b = 0; b < SECOND; b++) for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    let sum = weights.b2[b]
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const v = 2 * y + i - 1
      const u = 2 * x + j - 1
      if (v < 0 || v > 13 || u < 0 || u > 13) continue
      for (let a = 0; a < FIRST; a++) sum += weights.c2[(b * FIRST + a) * 9 + i * 3 + j] * one[a * 196 + v * 14 + u]
    }
    two[b * 49 + y * 7 + x] = Math.max(0, sum)
  }

  const raw = Array.from({ length: 10 }, (_, digit) =>
    two.reduce((sum, value, index) => sum + value * weights.w[digit * two.length + index], weights.b[digit]))
  const highest = Math.max(...raw)
  const powers = raw.map(value => Math.exp(value - highest))
  const total = powers.reduce((sum, value) => sum + value, 0)
  const scores = powers.map(value => value / total)

  return {
    digit: scores.indexOf(Math.max(...scores)), scores,
    features: Array.from({ length: FIRST }, (_, index) => one.slice(index * 196, index * 196 + 196)),
  }
}

type Point = readonly [x: number, y: number]

/* The strokes, fitted in 20 x 20 and centred by their weight as in MNIST. */
export function rasterize(strokes: readonly (readonly Point[])[]): Float32Array | null {
  const points = strokes.flat()
  if (points.length < 2) return null
  const xs = points.map(point => point[0])
  const ys = points.map(point => point[1])
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const size = Math.max(right - left, bottom - top)
  if (size < 4) return null

  const width = 1.7
  const scale = (20 - width) / size
  const lines = strokes.map(stroke => stroke.map(([x, y]): Point =>
    [(x - (left + right) / 2) * scale + 13.5, (y - (top + bottom) / 2) * scale + 13.5]))
  const image = new Float32Array(SIDE * SIDE)

  for (let y = 2; y < 26; y++) for (let x = 2; x < 26; x++) {
    let nearest = Infinity
    for (const line of lines) for (let index = 0; index < line.length; index++) {
      const [x1, y1] = line[Math.max(0, index - 1)]
      const [x2, y2] = line[index]
      const [dx, dy] = [x2 - x1, y2 - y1]
      const along = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy + 1e-9)))
      nearest = Math.min(nearest, Math.hypot(x - x1 - along * dx, y - y1 - along * dy))
    }
    image[y * SIDE + x] = Math.max(0, Math.min(1, width / 2 + .6 - nearest))
  }

  let mass = 0
  let sumX = 0
  let sumY = 0
  image.forEach((value, index) => { mass += value; sumX += value * (index % SIDE); sumY += value * Math.floor(index / SIDE) })
  const shiftX = Math.round(13.5 - sumX / mass)
  const shiftY = Math.round(13.5 - sumY / mass)
  return image.map((_, index) => {
    const x = index % SIDE - shiftX
    const y = Math.floor(index / SIDE) - shiftY
    return x >= 0 && y >= 0 && x < SIDE && y < SIDE ? image[y * SIDE + x] : 0
  })
}
