import type { Game } from './GameScreen'

/* A road of segments seen in perspective, two laps against five rivals. */
const SEGMENT = 200
const COUNT = 900
const LENGTH = SEGMENT * COUNT
const ROAD = 1700
const LAPS = 2
const MAX = 9600
const VIEW = 130
const CAMERA = 900
const colors = ['#ff4d6a', '#3aa0ff', '#ffc83d', '#b56bff', '#ff8a3c']

const curveAt = (index: number) => Math.sin(index / 58) * 2.6 * (Math.sin(index / 173) > -.35 ? 1 : 0) + Math.sin(index / 211) * 1.6
const hillAt = (index: number) => Math.sin(index / COUNT * Math.PI * 6) * 900 + Math.sin(index / COUNT * Math.PI * 14) * 340
const wrap = (value: number) => ((value % LENGTH) + LENGTH) % LENGTH

export function createCircuit(): Game {
  const rivals = colors.map((color, index) => ({ color, z: 900 + index * 620, x: index % 2 ? .45 : -.45, speed: MAX * (.74 + index * .038) }))
  let position = 0
  let x = 0
  let speed = 0
  let time = 0
  let countdown = 3
  let shake = 0
  const status = { score: 0, detail: '', over: false, won: false }
  const place = () => 1 + rivals.filter(rival => rival.z > position).length

  return {
    status,
    update(seconds, { pad }) {
      if (countdown > 0) { countdown -= seconds; return }
      time += seconds
      const gas = Math.max(pad.rt, pad.held('a') || pad.y < -.4 ? 1 : 0)
      const brake = Math.max(pad.lt, pad.held('b') || pad.held('x') || pad.y > .4 ? 1 : 0)
      const outside = Math.abs(x) > 1.05
      const top = outside ? MAX * .38 : MAX
      speed += (gas * 4300 - brake * 9000 - (gas ? 0 : 1700)) * seconds
      if (speed > top) speed -= 9000 * seconds
      speed = Math.max(0, Math.min(speed, MAX))
      const ratio = speed / MAX
      x += pad.x * 2.5 * ratio * seconds - curveAt(Math.floor(position / SEGMENT)) * ratio * ratio * .32 * seconds
      x = Math.max(-1.8, Math.min(1.8, x))
      position += speed * seconds
      shake = outside && speed > 800 ? 1 : 0
      for (const rival of rivals) {
        rival.z += rival.speed * (1 - Math.abs(curveAt(Math.floor(rival.z / SEGMENT))) * .018) * seconds
        const gap = rival.z - position
        if (gap > 0 && gap < 260 && Math.abs(rival.x - x) < .42 && speed > rival.speed) { speed = rival.speed * .55; shake = 3 }
      }
      if (position >= LENGTH * LAPS) {
        const rank = place()
        status.over = true
        status.won = rank === 1
        status.score = Math.max(0, Math.round((7 - rank) * 400 + Math.max(0, 160 - time) * 12))
      }
    },
    draw(c, { width, height, pad }) {
      const sky = c.createLinearGradient(0, 0, 0, height * .6)
      sky.addColorStop(0, '#170a3a'); sky.addColorStop(.6, '#8c1d6b'); sky.addColorStop(1, '#ff9a4d')
      c.fillStyle = sky; c.fillRect(0, 0, width, height)
      const base = Math.floor(position / SEGMENT)
      const turn = curveAt(base)
      c.fillStyle = '#ffdf8f'; c.beginPath(); c.arc(width * .5 - turn * 26, height * .4, 88, 0, 7); c.fill()
      c.fillStyle = '#2a1145'; c.beginPath(); c.moveTo(0, height * .56)
      for (let i = 0; i <= 16; i++) c.lineTo(i * width / 16, height * (.47 - Math.abs(Math.sin(i * 1.7 + 1)) * .13) + turn * (i - 8))
      c.lineTo(width, height * .56); c.fill()

      const eye = hillAt(position / SEGMENT) + CAMERA
      const offset = (position % SEGMENT) / SEGMENT
      const depth = .84
      let bend = 0
      let drift = -curveAt(base) * offset
      let floor = height
      const lines: { x: number; y: number; w: number; scale: number; clip: number }[] = []
      for (let n = 0; n < VIEW; n++) {
        const index = base + n
        const z = (n + 1 - offset) * SEGMENT
        const scale = depth / z
        const line = {
          x: width / 2 + scale * (-x * ROAD - bend) * width / 2,
          y: height / 2 - scale * (hillAt(index % COUNT) - eye) * height / 2 * 1.5, w: scale * ROAD * width / 2, scale, clip: floor,
        }
        bend += drift
        drift += curveAt(index)
        lines.push(line)
        const last = lines[n - 1] as typeof line | undefined
        if (!last || line.y >= floor) continue
        const dark = Math.floor(index / 4) % 2 === 0
        c.fillStyle = dark ? '#0d2b20' : '#113627'
        c.fillRect(0, line.y, width, floor - line.y + 1)
        const quad = (color: string, from: number, to: number) => {
          c.fillStyle = color; c.beginPath()
          c.moveTo(last.x + last.w * from, last.y); c.lineTo(last.x + last.w * to, last.y); c.lineTo(line.x + line.w * to, line.y); c.lineTo(line.x + line.w * from, line.y); c.fill()
        }
        quad(dark ? '#2ee07a' : '#eafff2', -1.12, 1.12)
        quad(index % COUNT < 3 ? '#f4f6f8' : dark ? '#2b2f3a' : '#30343f', -1, 1)
        if (dark) { quad('#dfe6ee', -.35, -.32); quad('#dfe6ee', .32, .35) }
        floor = line.y
      }
      for (let n = VIEW - 1; n > 0; n--) {
        const line = lines[n]
        const index = (base + n) % COUNT
        if (index % 12 === 0 && line.y < height) {
          const size = line.scale * 1500 * width / 2
          const side = index % 24 ? 1 : -1
          const px = line.x + side * line.w * 1.55
          if (line.y <= line.clip + 2) {
            c.fillStyle = '#1b3a57'; c.fillRect(px - size * .04, line.y - size, size * .08, size)
            c.fillStyle = side > 0 ? '#ff5fa2' : '#37e0ff'; c.fillRect(px - size * .32, line.y - size * 1.1, size * .64, size * .26)
          }
        }
        for (const rival of rivals) if (Math.floor(wrap(rival.z) / SEGMENT) === index && rival.z - position < VIEW * SEGMENT && rival.z > position && line.y <= line.clip + 2) {
          car(c, line.x + rival.x * line.w, line.y, line.scale * 620 * width / 2, rival.color, 0)
        }
      }
      car(c, width / 2 + (shake ? Math.sin(performance.now() / 18) * shake * 2 : 0), height - 40, 250, '#12c25c', countdown > 0 ? 0 : pad.x)

      c.fillStyle = '#0009'; c.fillRect(28, 26, 300, 78); c.fillRect(width - 258, height - 108, 230, 80)
      c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '600 40px Bahnschrift, sans-serif'
      c.fillText(`${place()}/6`, 46, 80); c.font = '500 24px Bahnschrift, sans-serif'
      c.fillText(`${Math.min(LAPS, Math.floor(position / LENGTH) + 1)}/${LAPS}   ${time.toFixed(1)} s`, 142, 76)
      c.textAlign = 'right'; c.font = '600 46px Bahnschrift, sans-serif'; c.fillText(String(Math.round(speed / MAX * 312)), width - 110, height - 52)
      c.font = '500 20px Bahnschrift, sans-serif'; c.fillText('km/h', width - 48, height - 52)
      if (countdown > 0) { c.textAlign = 'center'; c.font = '700 150px Bahnschrift, sans-serif'; c.fillText(String(Math.ceil(countdown)), width / 2, height * .42) }
    },
  }
}

function car(c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, lean: number) {
  if (size < 3) return
  c.save(); c.translate(x, y); c.scale(size / 100, size / 100); c.rotate(lean * .035)
  c.fillStyle = '#0006'; c.beginPath(); c.ellipse(0, 0, 54, 7, 0, 0, 7); c.fill()
  c.fillStyle = '#0a0c10'; c.fillRect(-45, -15, 20, 16); c.fillRect(25, -15, 20, 16)
  c.fillStyle = color; c.beginPath(); c.roundRect(-48, -34, 96, 26, 8); c.fill()
  c.beginPath(); c.moveTo(-36, -32); c.lineTo(-24 + lean * 3, -55); c.lineTo(24 + lean * 3, -55); c.lineTo(36, -32); c.fill()
  c.fillStyle = '#0c1a22'; c.beginPath(); c.moveTo(-29, -34); c.lineTo(-20 + lean * 3, -51); c.lineTo(20 + lean * 3, -51); c.lineTo(29, -34); c.fill()
  c.fillStyle = '#ff3d55'; c.fillRect(-44, -28, 18, 7); c.fillRect(26, -28, 18, 7)
  c.fillStyle = '#0005'; c.fillRect(-52, -60, 104, 5)
  c.restore()
}
