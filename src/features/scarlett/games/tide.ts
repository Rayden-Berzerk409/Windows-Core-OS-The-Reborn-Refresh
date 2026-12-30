import { playTone } from '../../gamepad/sounds'
import { bar, caption, clamp, createPress, createShade, font, pick, sequence, type Game } from './kit'

/* A dark trench, six relics at the bottom and something that follows the light. */
const WIDE = 2400
const DEEP = 3500
const FLOOR = DEEP - 130
const SURFACE = 130
const SUB = 30

const left = (y: number) => 170 + Math.sin(y / 310) * 120 + Math.sin(y / 127) * 42 + Math.min(1, y / 900) * 90
const right = (y: number) => WIDE - 170 + Math.sin(y / 270 + 2) * 120 + Math.sin(y / 113) * 42 - Math.min(1, y / 900) * 90

const scene = sequence(77)
const rocks = Array.from({ length: 26 }, (_, index) => {
  const y = 620 + index * 105 + scene() * 50
  return { x: 420 + ((index * 611) % 1560) + scene() * 80, y, r: 58 + scene() * 74, bumps: Array.from({ length: 10 }, () => .82 + scene() * .24) }
})
const free = (x: number, y: number, room: number) => rocks.every(rock => Math.hypot(rock.x - x, rock.y - y) > rock.r + room)
/* Moves a point sideways until nothing covers it. */
function settle(x: number, y: number, room = 60) {
  for (let step = 0; step < 60; step++) for (const side of [1, -1]) {
    const next = x + side * step * 30
    if (next > left(y) + room && next < right(y) - room && free(next, y, room)) return { x: next, y }
  }
  return { x, y }
}
const relicSpots = [[620, 860], [1830, 1290], [520, 1760], [1700, 2230], [880, 2790], [1560, 3240]].map(([x, y]) => settle(x, y))
const vents = [[1500, 1010], [960, 1840], [1880, 2560], [640, 3140]].map(([x, y]) => settle(x, y))
const weeds = Array.from({ length: 40 }, () => ({ x: 300 + scene() * 1800, h: 50 + scene() * 120, sway: scene() * 6 }))

export function createTide(): Game {
  const press = createPress()
  const shade = createShade(1280, 720)
  const relics = relicSpots.map(spot => ({ ...spot, taken: false }))
  const fish = Array.from({ length: 26 }, () => ({ x: pick(400, 2000), y: pick(300, 3000), speed: pick(-70, 70), size: pick(5, 11) }))
  const sub = { x: WIDE / 2, y: 190, vx: 0, vy: 0, angle: .6 }
  const beast = { x: 1200, y: 2500, angle: 0, mood: 'roam' as 'roam' | 'hunt' | 'flee', wait: 0, toX: 1200, toY: 2100, trail: [] as { x: number; y: number }[] }
  let bubbles: { x: number; y: number; r: number }[] = []
  let time = 0
  let oxygen = 1
  let hull = 3
  let safe = 0
  let lamp = true
  let sonar = 9
  let heart = 0
  let note = { key: 'tideStart', left: 5 }
  const status = { score: 0, over: false, won: false }
  const found = () => relics.filter(relic => relic.taken).length

  function moveBeast(seconds: number) {
    const far = Math.hypot(sub.x - beast.x, sub.y - beast.y)
    const depth = sub.y > 900
    beast.wait -= seconds
    if (beast.mood === 'roam' && depth && far < (lamp ? 620 : 190)) {
      beast.mood = 'hunt'
      beast.wait = 1.4
      note = { key: 'tideBeast', left: 3 }
      playTone(70, 1.1, .5, 'sawtooth')
    }
    if (beast.mood === 'hunt') {
      if (lamp || far < 190) beast.wait = 1.4
      if (beast.wait < 0 || !depth) { beast.mood = 'roam'; beast.wait = 0 }
      beast.toX = sub.x; beast.toY = sub.y
      if (far < 58 && safe <= 0) {
        hull--
        safe = 2.5
        beast.mood = 'flee'; beast.wait = 7; beast.toX = sub.x > WIDE / 2 ? 500 : 1900; beast.toY = clamp(sub.y + 900, 1300, FLOOR - 200)
        sub.vx += (sub.x - beast.x) * 7; sub.vy += (sub.y - beast.y) * 7
        playTone(110, .5, .6, 'square')
        if (hull <= 0) status.over = true
      }
    } else if (beast.wait <= 0 || Math.hypot(beast.toX - beast.x, beast.toY - beast.y) < 70) {
      beast.mood = 'roam'; beast.wait = 9; beast.toX = pick(500, 1900); beast.toY = clamp(sub.y + pick(-500, 900), 1100, FLOOR - 120)
    }
    const goal = Math.atan2(beast.toY - beast.y, beast.toX - beast.x)
    beast.angle += Math.atan2(Math.sin(goal - beast.angle), Math.cos(goal - beast.angle)) * Math.min(1, seconds * 2.6)
    const speed = beast.mood === 'hunt' ? 205 + found() * 7 : beast.mood === 'flee' ? 300 : 115
    beast.x += Math.cos(beast.angle) * speed * seconds
    beast.y += Math.sin(beast.angle + Math.sin(time * 3) * .25) * speed * seconds
    const head = beast.trail[0]
    if (!head || Math.hypot(head.x - beast.x, head.y - beast.y) > 15) beast.trail = [{ x: beast.x, y: beast.y }, ...beast.trail].slice(0, 26)
    // A heartbeat that gets faster as it comes closer.
    heart -= seconds
    if (far < 800 && heart <= 0) { heart = clamp(far / 640, .32, 1.2); playTone(52, .14, .5); }
  }

  return {
    status,
    update(seconds, { pad }) {
      time += seconds; safe -= seconds; sonar += seconds; note.left -= seconds
      sub.vx += (pad.x * 640 - sub.vx * 2) * seconds
      sub.vy += (pad.y * 640 - sub.vy * 2 + 8) * seconds
      sub.x += sub.vx * seconds
      sub.y += sub.vy * seconds
      const aimX = pad.rx || pad.x
      const aimY = pad.ry || pad.y
      if (Math.hypot(aimX, aimY) > .3) {
        const goal = Math.atan2(aimY, aimX)
        sub.angle += Math.atan2(Math.sin(goal - sub.angle), Math.cos(goal - sub.angle)) * Math.min(1, seconds * 6)
      }
      if (sub.y < 100) { sub.y = 100; sub.vy = Math.max(0, sub.vy) }
      if (sub.y > FLOOR - SUB) { sub.y = FLOOR - SUB; sub.vy = Math.min(0, sub.vy) }
      if (sub.x < left(sub.y) + SUB) { sub.x = left(sub.y) + SUB; sub.vx = Math.max(0, sub.vx) }
      if (sub.x > right(sub.y) - SUB) { sub.x = right(sub.y) - SUB; sub.vx = Math.min(0, sub.vx) }
      for (const rock of rocks) {
        const dx = sub.x - rock.x
        const dy = sub.y - rock.y
        const far = Math.hypot(dx, dy) || 1
        const near = rock.r + SUB - far
        if (near <= 0) continue
        const into = (sub.vx * dx + sub.vy * dy) / far
        sub.x += dx / far * near; sub.y += dy / far * near
        if (into < 0) { sub.vx -= dx / far * into * 1.3; sub.vy -= dy / far * into * 1.3 }
      }

      if (press(pad, 'lamp', 'x', 'b')) { lamp = !lamp; playTone(lamp ? 520 : 300, .05, .4) }
      if (press(pad, 'sonar', 'a') && sonar > 3) {
        sonar = 0
        playTone(880, .7, .5)
        // It hears the sonar too.
        if (beast.mood === 'roam' && Math.hypot(sub.x - beast.x, sub.y - beast.y) < 1300) { beast.toX = sub.x; beast.toY = Math.max(1000, sub.y); beast.wait = 7 }
      }
      const venting = vents.some(vent => Math.abs(vent.x - sub.x) < 70 && sub.y < vent.y + 30 && sub.y > vent.y - 260)
      oxygen = clamp(oxygen + (sub.y < SURFACE + 60 ? .5 : venting ? .3 : -.0125) * seconds, 0, 1)
      if (oxygen <= 0) status.over = true
      for (const relic of relics) if (!relic.taken && Math.hypot(relic.x - sub.x, relic.y - sub.y) < 62) {
        relic.taken = true
        playTone(660, .12, .6); playTone(990, .3, .6, 'sine', .1)
        note = { key: found() === relics.length ? 'tideUp' : 'tideRelic', left: 4 }
      }
      moveBeast(seconds)

      if (Math.random() < seconds * 7) bubbles.push({ x: sub.x - Math.cos(sub.angle) * 40, y: sub.y - 8, r: pick(2, 6) })
      for (const vent of vents) if (Math.random() < seconds * 9) bubbles.push({ x: vent.x + pick(-34, 34), y: vent.y + 30, r: pick(3, 11) })
      for (const bubble of bubbles) { bubble.y -= (50 + bubble.r * 9) * seconds; bubble.x += Math.sin(time * 3 + bubble.r * 9) * 20 * seconds }
      bubbles = bubbles.filter(bubble => bubble.y > 90 && Math.abs(bubble.y - sub.y) < 700).slice(-160)
      for (const swimmer of fish) {
        swimmer.x += swimmer.speed * seconds
        if (swimmer.x < left(swimmer.y) + 20 || swimmer.x > right(swimmer.y) - 20) swimmer.speed *= -1
        swimmer.x = clamp(swimmer.x, left(swimmer.y) + 20, right(swimmer.y) - 20)
      }
      if (found() === relics.length && sub.y < SURFACE + 40) { status.over = true; status.won = true }
      status.score = found() * 200 + (status.won ? Math.round(oxygen * 400) + hull * 200 : 0)
    },
    draw(c, { width, height, say }) {
      const camX = clamp(sub.x - width / 2, 0, WIDE - width)
      const camY = clamp(sub.y - height / 2, 0, DEEP - height)
      const deep = clamp(sub.y / 1700, 0, 1)
      const water = c.createLinearGradient(0, -camY, 0, DEEP - camY)
      water.addColorStop(0, '#36c5d6'); water.addColorStop(.2, '#0d6a8c'); water.addColorStop(.5, '#093b5e'); water.addColorStop(1, '#051a33')
      c.fillStyle = water; c.fillRect(0, 0, width, height)
      c.save(); c.translate(-camX, -camY)
      if (camY < 900) {
        c.fillStyle = '#ffe9c2'; c.fillRect(0, -10, WIDE, 92)
        c.fillStyle = '#ffffff16'
        for (let i = 0; i < 9; i++) { const x = i * 290 + Math.sin(time * .4 + i) * 40; c.beginPath(); c.moveTo(x, 80); c.lineTo(x + 70, 80); c.lineTo(x - 130, 1000); c.lineTo(x - 300, 1000); c.fill() }
        c.fillStyle = '#e8fbff'; c.beginPath(); c.moveTo(0, 100)
        for (let x = 0; x <= WIDE; x += 40) c.lineTo(x, 82 + Math.sin(x / 70 + time * 1.6) * 6)
        for (let x = WIDE; x >= 0; x -= 40) c.lineTo(x, 90 + Math.sin(x / 70 + time * 1.6) * 6)
        c.fill()
      }
      for (const swimmer of fish) {
        c.fillStyle = '#7fe0e6aa'; c.beginPath(); c.ellipse(swimmer.x, swimmer.y, swimmer.size * 1.7, swimmer.size * .7, 0, 0, 7); c.fill()
        const tail = swimmer.x - Math.sign(swimmer.speed) * swimmer.size * 1.4
        c.beginPath(); c.moveTo(tail, swimmer.y); c.lineTo(tail - Math.sign(swimmer.speed) * swimmer.size, swimmer.y - swimmer.size * .7); c.lineTo(tail - Math.sign(swimmer.speed) * swimmer.size, swimmer.y + swimmer.size * .7); c.fill()
      }
      for (const vent of vents) {
        c.fillStyle = '#0c2a3d'; c.beginPath(); c.moveTo(vent.x - 58, vent.y + 62); c.lineTo(vent.x - 24, vent.y + 24); c.lineTo(vent.x + 24, vent.y + 24); c.lineTo(vent.x + 58, vent.y + 62); c.fill()
        c.fillStyle = '#6ff2d0'; c.beginPath(); c.ellipse(vent.x, vent.y + 25, 24, 6, 0, 0, 7); c.fill()
      }
      for (const relic of relics) if (!relic.taken) {
        const y = relic.y + Math.sin(time * 2 + relic.x) * 6
        c.fillStyle = '#ffd16633'; c.beginPath(); c.arc(relic.x, y, 34 + Math.sin(time * 3) * 4, 0, 7); c.fill()
        c.fillStyle = '#ffd166'; c.beginPath(); c.arc(relic.x, y - 7, 11, 0, 7); c.fill()
        c.beginPath(); c.moveTo(relic.x - 7, y); c.lineTo(relic.x + 7, y); c.lineTo(relic.x + 16, y + 22); c.lineTo(relic.x - 16, y + 22); c.fill()
      }
      // The creature, from the tail to the head.
      for (let i = beast.trail.length - 1; i >= 0; i--) {
        const part = beast.trail[i]
        const size = 40 * Math.sin(Math.PI * clamp(1 - i / 27, .06, .72)) + 5
        c.fillStyle = i % 4 === 2 ? '#0c4a57' : '#06202f'; c.beginPath(); c.arc(part.x, part.y, size, 0, 7); c.fill()
        if (i % 6 === 3) { c.fillStyle = '#2de0d0aa'; c.beginPath(); c.arc(part.x, part.y, 3.5, 0, 7); c.fill() }
      }
      c.save(); c.translate(beast.x, beast.y); c.rotate(beast.angle); if (Math.cos(beast.angle) < 0) c.scale(1, -1)
      const jaw = beast.mood === 'hunt' ? .32 + Math.sin(time * 9) * .12 : .06
      c.fillStyle = '#06202f'
      for (const side of [-1, 1]) { c.save(); c.rotate(side * jaw); c.beginPath(); c.moveTo(-26, 0); c.lineTo(-20, side * 34); c.quadraticCurveTo(36, side * 30, 66, side * 3); c.lineTo(-10, 0); c.fill()
        c.fillStyle = '#d7f5f2'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(16 + i * 12, side * 3); c.lineTo(22 + i * 12, -side * 7); c.lineTo(28 + i * 12, side * 3); c.fill() } c.fillStyle = '#06202f'; c.restore() }
      c.fillStyle = beast.mood === 'hunt' ? '#ff5a4d' : '#c8fff4'; c.beginPath(); c.arc(8, -17, 6, 0, 7); c.fill(); c.restore()

      for (const rock of rocks) {
        if (rock.y + rock.r < camY || rock.y - rock.r > camY + height) continue
        const outline = (scale: number, lift: number) => { c.beginPath(); rock.bumps.forEach((bump, i) => c.lineTo(rock.x + Math.cos(i * .628) * rock.r * bump * scale, rock.y - lift + Math.sin(i * .628) * rock.r * bump * scale)); c.fill() }
        c.fillStyle = '#0a2536'; outline(1.06, 0); c.fillStyle = '#12394d'; outline(.84, rock.r * .1); c.fillStyle = '#1a4a5e'; outline(.5, rock.r * .28)
      }
      for (const [edge, end] of [[left, -40], [right, WIDE + 40]] as const) for (const [shift, color] of [[26, '#0d2c40'], [0, '#071a29']] as const) {
        c.fillStyle = color; c.beginPath(); c.moveTo(end, camY - 20)
        for (let y = camY - 20; y <= camY + height + 40; y += 20) c.lineTo(edge(y) + (end < 0 ? shift : -shift) + Math.sin(y / 17) * 5, y)
        c.lineTo(end, camY + height + 40); c.fill()
      }
      if (camY + height > FLOOR - 160) {
        c.strokeStyle = '#1b6b5c'; c.lineWidth = 7; c.lineCap = 'round'
        for (const weed of weeds) { c.beginPath(); c.moveTo(weed.x, FLOOR + 20); c.quadraticCurveTo(weed.x + Math.sin(time + weed.sway) * 26, FLOOR - weed.h / 2, weed.x + Math.sin(time * 1.2 + weed.sway) * 34, FLOOR - weed.h); c.stroke() }
        c.fillStyle = '#071a29'; c.beginPath(); c.moveTo(0, DEEP); for (let x = 0; x <= WIDE; x += 40) c.lineTo(x, FLOOR + Math.sin(x / 90) * 14); c.lineTo(WIDE, DEEP); c.fill()
      }
      c.strokeStyle = '#d8fbff88'; c.lineWidth = 2
      for (const bubble of bubbles) { c.beginPath(); c.arc(bubble.x, bubble.y, bubble.r, 0, 7); c.stroke() }

      if (safe <= 0 || Math.floor(time * 12) % 2) {
        c.save(); c.translate(sub.x, sub.y); if (Math.cos(sub.angle) < 0) c.scale(-1, 1)
        c.rotate(clamp(sub.vy / 900, -.35, .35))
        c.fillStyle = '#c98a1d'; c.beginPath(); c.moveTo(-36, 0); c.lineTo(-54, -17); c.lineTo(-50, 0); c.lineTo(-54, 17); c.fill()
        c.save(); c.translate(-56, 0); c.scale(1, Math.sin(time * 26)); c.fillStyle = '#e8edf2'; c.fillRect(-3, -17, 6, 34); c.restore()
        c.fillStyle = '#ffc83d'; c.beginPath(); c.roundRect(-40, -22, 82, 44, 22); c.fill(); c.beginPath(); c.roundRect(-14, -37, 26, 20, 5); c.fill(); c.fillRect(2, -48, 5, 14)
        c.fillStyle = '#e09e1c'; c.beginPath(); c.roundRect(-38, 6, 78, 14, 9); c.fill()
        c.fillStyle = '#0e3b52'; c.beginPath(); c.arc(20, -3, 14, 0, 7); c.fill(); c.fillStyle = '#9ff0ff'; c.beginPath(); c.arc(20, -3, 10, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(17, -7, 3, 0, 7); c.fill()
        c.fillStyle = '#0e3b52'; c.beginPath(); c.arc(-12, -3, 7, 0, 7); c.fill(); c.restore()
      }
      c.restore()

      const x = sub.x - camX
      const y = sub.y - camY
      shade.begin(`rgba(1,9,22,${.06 + deep * .84})`)
      shade.hole(x, y, lamp ? 190 : 120, lamp ? .8 : .45)
      if (lamp) shade.cone(x, y, 640, sub.angle, .46)
      for (const vent of vents) shade.hole(vent.x - camX, vent.y - camY - 20, 130, .5)
      for (const relic of relics) if (!relic.taken) shade.hole(relic.x - camX, relic.y - camY, sonar < 4 ? 130 : 46, .75)
      if (sonar < 4) shade.hole(beast.x - camX, beast.y - camY, 170, .6 * (1 - sonar / 4))
      shade.paint(c)
      // What shines by itself is seen without the lamp.
      const angry = beast.mood === 'hunt'
      c.fillStyle = angry ? '#ff7a6b' : '#2de0d0'
      beast.trail.forEach((part, i) => { if (i % 3 === 2) { c.globalAlpha = .75 - i * .02; c.beginPath(); c.arc(part.x - camX, part.y - camY, 4.5 - i * .1, 0, 7); c.fill() } })
      c.globalAlpha = 1
      c.beginPath(); c.arc(beast.x - camX + Math.cos(beast.angle) * 8 + Math.sin(beast.angle) * 17 * Math.sign(Math.cos(beast.angle) || 1), beast.y - camY + Math.sin(beast.angle) * 8 - Math.abs(Math.cos(beast.angle)) * 17, angry ? 7 : 5, 0, 7); c.fill()
      if (lamp) {
        const beam = c.createRadialGradient(x, y, 20, x, y, 560); beam.addColorStop(0, '#fff3b84d'); beam.addColorStop(1, '#fff3b800')
        c.fillStyle = beam; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 560, sub.angle - .32, sub.angle + .32); c.fill()
      }
      if (sonar < 1.6) { c.strokeStyle = `rgba(125,255,214,${1 - sonar / 1.6})`; c.lineWidth = 4; for (const late of [0, .16]) if (sonar > late) { c.beginPath(); c.arc(x, y, (sonar - late) * 760, 0, 7); c.stroke() } }
      if (sonar < 4 || found() === relics.length) {
        const targets = found() === relics.length ? [{ x: sub.x, y: 90 }] : relics.filter(relic => !relic.taken)
        const next = targets.reduce((best, item) => Math.hypot(item.x - sub.x, item.y - sub.y) < Math.hypot(best.x - sub.x, best.y - sub.y) ? item : best)
        c.save(); c.translate(x, y); c.rotate(Math.atan2(next.y - sub.y, next.x - sub.x)); c.fillStyle = '#7dffd6'; c.beginPath(); c.moveTo(112, 0); c.lineTo(88, -13); c.lineTo(95, 0); c.lineTo(88, 13); c.fill(); c.restore()
      }

      c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = font(34); c.fillText(`${found()}/${relics.length}`, 74, 64)
      c.fillStyle = '#ffd166'; c.beginPath(); c.arc(50, 45, 10, 0, 7); c.fill(); c.beginPath(); c.moveTo(43, 52); c.lineTo(57, 52); c.lineTo(65, 70); c.lineTo(35, 70); c.fill()
      for (let i = 0; i < 3; i++) { c.fillStyle = i < hull ? '#ffc83d' : '#ffffff2e'; c.beginPath(); c.roundRect(160 + i * 42, 44, 34, 18, 9); c.fill() }
      c.fillStyle = '#fff'; c.font = font(20, 500); c.fillText(say('oxygen'), 40, height - 58); bar(c, 40, height - 46, 260, oxygen, oxygen < .25 ? '#ff5a4d' : '#6fe7ff')
      c.fillStyle = '#fff'; c.textAlign = 'right'; c.font = font(26, 500); c.fillText(`${Math.round((sub.y - 100) / 6)} m`, width - 40, height - 38)
      if (note.left > 0) caption(c, say(note.key), width / 2, height - 60)
    },
  }
}
