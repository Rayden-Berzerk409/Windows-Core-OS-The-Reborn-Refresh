import type { Board, BoardItem } from '../core/aruba.types'

export interface Camera { readonly x: number; readonly y: number; readonly scale: number }
export type Drawable = Exclude<BoardItem, { kind: 'note' }>

export const noteWidth = 190

export function drawBackground(context: CanvasRenderingContext2D, background: Board['background'], camera: Camera, width: number, height: number) {
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  if (background === 'plain') return
  let step = 40 * camera.scale
  while (step < 18) step *= 2
  const x0 = camera.x % step
  const y0 = camera.y % step
  if (background === 'dots') {
    context.fillStyle = '#c9d2d8'
    for (let x = x0; x < width; x += step) for (let y = y0; y < height; y += step) context.fillRect(x - 1, y - 1, 2, 2)
    return
  }
  context.strokeStyle = '#e4eaee'
  context.lineWidth = 1
  context.beginPath()
  for (let x = x0; x < width; x += step) { context.moveTo(x, 0); context.lineTo(x, height) }
  for (let y = y0; y < height; y += step) { context.moveTo(0, y); context.lineTo(width, y) }
  context.stroke()
}

/* The context already has the camera applied. */
export function drawItem(context: CanvasRenderingContext2D, item: Drawable) {
  context.save()
  context.strokeStyle = item.color
  context.fillStyle = item.color
  context.lineCap = context.lineJoin = 'round'
  context.lineWidth = item.size

  if (item.kind === 'shape') {
    const { x, y, toX, toY } = item
    context.beginPath()
    if (item.shape === 'rect') context.roundRect(Math.min(x, toX), Math.min(y, toY), Math.abs(toX - x), Math.abs(toY - y), 6)
    else if (item.shape === 'ellipse') context.ellipse((x + toX) / 2, (y + toY) / 2, Math.abs(toX - x) / 2, Math.abs(toY - y) / 2, 0, 0, Math.PI * 2)
    else {
      const angle = Math.atan2(toY - y, toX - x)
      const head = 12 + item.size * 2
      context.moveTo(x, y)
      context.lineTo(toX, toY)
      for (const side of [-.5, .5]) {
        context.moveTo(toX, toY)
        context.lineTo(toX - head * Math.cos(angle + side), toY - head * Math.sin(angle + side))
      }
    }
    context.stroke()
    context.restore()
    return
  }

  const { points, highlighter, size } = item
  if (highlighter) {
    context.globalAlpha = .38
    context.globalCompositeOperation = 'multiply'
  }
  if (points.length <= 3) {
    context.beginPath()
    context.arc(points[0], points[1], size / 2, 0, Math.PI * 2)
    context.fill()
  } else if (highlighter || points.every((value, index) => index % 3 !== 2 || value === points[2])) {
    // Curves through the middle of each segment keep the ink smooth.
    context.beginPath()
    context.moveTo(points[0], points[1])
    for (let i = 3; i < points.length - 3; i += 3) {
      context.quadraticCurveTo(points[i], points[i + 1], (points[i] + points[i + 3]) / 2, (points[i + 1] + points[i + 4]) / 2)
    }
    context.lineTo(points[points.length - 3], points[points.length - 2])
    context.stroke()
  } else {
    // A real pen changes the width with its pressure.
    for (let i = 3; i < points.length; i += 3) {
      context.beginPath()
      context.lineWidth = size * (.35 + points[i + 2] * 1.3)
      context.moveTo(points[i - 3], points[i - 2])
      context.lineTo(points[i], points[i + 1])
      context.stroke()
    }
  }
  context.restore()
}

function distance(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const length = (bx - ax) ** 2 + (by - ay) ** 2
  const k = length ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / length)) : 0
  return Math.hypot(px - ax - k * (bx - ax), py - ay - k * (by - ay))
}

export function touches(item: BoardItem, x: number, y: number, radius: number): boolean {
  if (item.kind === 'note') return false
  const reach = radius + item.size / 2
  if (item.kind === 'stroke') {
    const { points } = item
    if (points.length <= 3) return Math.hypot(x - points[0], y - points[1]) <= reach
    for (let i = 3; i < points.length; i += 3) if (distance(x, y, points[i - 3], points[i - 2], points[i], points[i + 1]) <= reach) return true
    return false
  }
  const { x: ax, y: ay, toX: bx, toY: by } = item
  if (item.shape === 'arrow') return distance(x, y, ax, ay, bx, by) <= reach
  if (item.shape === 'ellipse') {
    const rx = Math.max(1, Math.abs(bx - ax) / 2)
    const ry = Math.max(1, Math.abs(by - ay) / 2)
    const angle = Math.atan2((y - (ay + by) / 2) / ry, (x - (ax + bx) / 2) / rx)
    return Math.hypot(x - (ax + bx) / 2 - rx * Math.cos(angle), y - (ay + by) / 2 - ry * Math.sin(angle)) <= reach
  }
  return [[ax, ay, bx, ay], [bx, ay, bx, by], [bx, by, ax, by], [ax, by, ax, ay]]
    .some(([a, b, c, d]) => distance(x, y, a, b, c, d) <= reach)
}

const paper = { yellow: '#ffe58a', aqua: '#a5ebe4', pink: '#ffc2d4', green: '#c5edb0', violet: '#d8ccff' } as const

/* Picture of the whole board, notes included, for the visitor to keep. */
export function exportBoard(board: Board, name: string) {
  const boxes = board.items.map(item => {
    if (item.kind === 'note') return [item.x, item.y, item.x + noteWidth, item.y + noteWidth]
    if (item.kind === 'shape') return [Math.min(item.x, item.toX), Math.min(item.y, item.toY), Math.max(item.x, item.toX), Math.max(item.y, item.toY)]
    const xs = item.points.filter((_, index) => index % 3 === 0)
    const ys = item.points.filter((_, index) => index % 3 === 1)
    return [xs.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b)), ys.reduce((a, b) => Math.max(a, b))]
  })
  if (!boxes.length) return
  const margin = 48
  const x = Math.min(...boxes.map(box => box[0])) - margin
  const y = Math.min(...boxes.map(box => box[1])) - margin
  const width = Math.max(...boxes.map(box => box[2])) + margin - x
  const height = Math.max(...boxes.map(box => box[3])) + margin - y
  const scale = Math.min(2, 6000 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const context = canvas.getContext('2d')
  if (!context) return
  drawBackground(context, board.background, { x: -x * scale, y: -y * scale, scale }, canvas.width, canvas.height)
  context.setTransform(scale, 0, 0, scale, -x * scale, -y * scale)
  for (const item of board.items) {
    if (item.kind !== 'note') { drawItem(context, item); continue }
    if (item.color) { context.fillStyle = paper[item.color]; context.fillRect(item.x, item.y, noteWidth, noteWidth) }
    context.fillStyle = '#242424'
    context.font = `${item.color ? 400 : 600} ${item.color ? 17 : 26}px "Segoe UI", sans-serif`
    const line = item.color ? 23 : 34
    let row = 0
    for (const paragraph of item.text.split('\n')) {
      let text = ''
      for (const word of paragraph.split(' ')) {
        const longer = text ? `${text} ${word}` : word
        if (text && context.measureText(longer).width > (item.color ? noteWidth - 28 : 340)) {
          context.fillText(text, item.x + 14, item.y + 32 + line * row++)
          text = word
        } else text = longer
      }
      context.fillText(text, item.x + 14, item.y + 32 + line * row++)
    }
  }
  canvas.toBlob(blob => {
    if (!blob) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${name.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'Whiteboard'}.png`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }, 'image/png')
}
