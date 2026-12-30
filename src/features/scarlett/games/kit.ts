import type { PadButton, readPad } from '../../../core/gamepad/gamepad'

export type Pad = ReturnType<typeof readPad>

export interface GameContext {
  readonly width: number
  readonly height: number
  readonly pad: Pad
  /* A text of the game in the language of the system. */
  readonly say: (key: string) => string
}

export interface Game {
  update: (seconds: number, context: GameContext) => void
  draw: (canvas: CanvasRenderingContext2D, context: GameContext) => void
  readonly status: { score: number; over: boolean; won: boolean }
  /* What a game without an end keeps when the player leaves. */
  save?: () => string
}

export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
export const pick = (from: number, to: number) => from + Math.random() * (to - from)
export const font = (size: number, weight = 600) => `${weight} ${size}px Bahnschrift, "Segoe UI", sans-serif`

/* The same scenery in every match: a sequence that only depends on its seed. */
export function sequence(seed: number) {
  let value = seed
  return () => { value = (value * 16807) % 2147483647; return value / 2147483647 }
}

/* True only in the instant in which one of the buttons goes down. */
export function createPress() {
  const before = new Set<string>()
  return (pad: Pad, name: string, ...buttons: PadButton[]) => {
    const down = buttons.some(pad.held)
    const fresh = down && !before.has(name)
    if (down) before.add(name); else before.delete(name)
    return fresh
  }
}

/* Darkness with holes of light. It is painted at half size: it is a blur. */
export function createShade(width: number, height: number) {
  const layer = document.createElement('canvas')
  layer.width = width / 2
  layer.height = height / 2
  const c = layer.getContext('2d')
  const light = (x: number, y: number, radius: number, strength: number) => {
    const glow = c!.createRadialGradient(x, y, 0, x, y, radius)
    glow.addColorStop(0, `rgba(0,0,0,${strength})`)
    glow.addColorStop(.55, `rgba(0,0,0,${strength * .62})`)
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    c!.fillStyle = glow
  }
  return {
    begin(color: string) {
      if (!c) return
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.globalCompositeOperation = 'source-over'
      c.clearRect(0, 0, layer.width, layer.height)
      c.fillStyle = color
      c.fillRect(0, 0, layer.width, layer.height)
      c.globalCompositeOperation = 'destination-out'
      c.scale(.5, .5)
    },
    hole(x: number, y: number, radius: number, strength = 1) {
      if (!c || radius <= 0) return
      light(x, y, radius, strength)
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    },
    cone(x: number, y: number, radius: number, angle: number, spread: number) {
      if (!c) return
      for (const [part, strength] of [[1, .5], [.72, .6]] as const) {
        light(x, y, radius, strength)
        c.beginPath(); c.moveTo(x, y); c.arc(x, y, radius, angle - spread * part, angle + spread * part); c.fill()
      }
    },
    paint(target: CanvasRenderingContext2D) { target.drawImage(layer, 0, 0, width, height) },
  }
}

/* A line of text with a dark plate behind it. */
export function caption(c: CanvasRenderingContext2D, text: string, x: number, y: number, size = 24, color = '#fff') {
  c.font = font(size, 500); c.textAlign = 'center'
  const width = c.measureText(text).width + 36
  c.fillStyle = '#000a'; c.beginPath(); c.roundRect(x - width / 2, y - size * 1.15, width, size * 1.75, 8); c.fill()
  c.fillStyle = color; c.fillText(text, x, y)
}

export function bar(c: CanvasRenderingContext2D, x: number, y: number, width: number, value: number, color: string) {
  c.fillStyle = '#0008'; c.beginPath(); c.roundRect(x, y, width, 12, 6); c.fill()
  if (value > .01) { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, Math.max(12, width * value), 12, 6); c.fill() }
}
