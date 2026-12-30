import { playTone } from '../../gamepad/sounds'
import { clamp, createPress, font, pick, type Game } from './kit'

/* A minute and a quarter of ramps. Only what lands on the wheels counts. */
const TIME = 75
const GOAL = 5000
const BASE = 0
const GRAVITY = 1500

type Kind = 'flat' | 'kicker' | 'hill' | 'bowl' | 'rail'
interface Piece { x: number; w: number; h: number; kind: Kind }

const cycle: readonly Kind[] = ['kicker', 'hill', 'rail', 'bowl', 'kicker', 'rail', 'hill', 'kicker', 'bowl', 'rail']
const shape: Record<Kind, () => { w: number; h: number }> = {
  flat: () => ({ w: pick(420, 640), h: 0 }), kicker: () => ({ w: 260, h: pick(105, 140) }), hill: () => ({ w: pick(620, 800), h: pick(90, 140) }),
  bowl: () => ({ w: pick(760, 940), h: pick(120, 170) }), rail: () => ({ w: pick(460, 760), h: 74 }),
}
const buildings = Array.from({ length: 26 }, (_, i) => ({ x: i * 150, w: 96 + i * 37 % 70, h: 150 + i * 83 % 260, lights: i * 7919 }))

export function createSkate(): Game {
  const press = createPress()
  const pieces: Piece[] = [{ x: -600, w: 1500, h: 0, kind: 'flat' }]
  let kind = 0
  const extend = (to: number) => {
    for (let last = pieces[pieces.length - 1]; last.x + last.w < to; last = pieces[pieces.length - 1]) {
      const next = last.kind === 'flat' ? cycle[kind++ % cycle.length] : 'flat'
      const size = shape[next]()
      // After a kicker there is room to land.
      pieces.push({ x: last.x + last.w, ...size, w: next === 'flat' && last.kind === 'kicker' ? size.w + 520 : size.w, kind: next })
    }
  }
  const pieceAt = (x: number) => pieces.find(piece => x >= piece.x && x < piece.x + piece.w) ?? pieces[0]
  /* Height over the street; upwards is positive. */
  function ground(x: number) {
    const piece = pieceAt(x)
    const part = (x - piece.x) / piece.w
    if (piece.kind === 'kicker') return BASE + piece.h * part ** 1.8
    if (piece.kind === 'hill') return BASE + piece.h * Math.sin(part * Math.PI) ** 2
    if (piece.kind === 'bowl') return BASE - piece.h * Math.sin(part * Math.PI) ** 2
    return BASE
  }
  const slope = (x: number) => { const piece = pieceAt(x); const ahead = Math.min(x + 3, piece.x + piece.w - .01); return (ground(ahead) - ground(ahead - 6)) / 6 }

  const me = { x: 0, y: 0, vx: 300, vy: 0, angle: 0, mode: 'ground' as 'ground' | 'air' | 'rail' | 'down', rest: 0 }
  let combo: string[] = []
  let points = 0
  let spun = 0
  let flip = 0
  let flips = 0
  let grab = 0
  let left = TIME
  let camera = 0
  let sparks: { x: number; y: number; vx: number; vy: number; life: number; color: string }[] = []
  let popup = { text: '', extra: '', life: 0, color: '#fff' }
  let zoom = 1
  let push = 0
  const status = { score: 0, over: false, won: false }

  const trick = (name: string, value: number) => { combo.push(name); points += value; playTone(480 + combo.length * 60, .08, .4) }
  const spray = (count: number, color: string) => { for (let i = 0; i < count; i++) sparks.push({ x: me.x + pick(-20, 20), y: me.y + 4, vx: me.vx * .4 + pick(-130, 130), vy: pick(30, 260), life: pick(.2, .6), color }) }

  function fall() {
    me.mode = 'down'; me.rest = 1.1; me.vx = 160
    combo = []; points = 0; spun = 0; flip = 0; grab = 0
    popup = { text: 'fall', extra: '', life: 1.4, color: '#ff8a7a' }
    spray(18, '#ffd9a8')
    playTone(120, .28, .7, 'square')
  }
  /* Turns that ended in the air become tricks when landing. */
  function countSpin() {
    const turns = Math.round(Math.abs(spun) / (Math.PI * 2))
    if (turns) trick(spun > 0 ? 'backflip' : 'frontflip', 550 * turns + (turns - 1) * 300)
    spun = 0
    if (grab > .18) trick('grab', Math.round(90 + grab * 320))
    grab = 0
  }
  function land(tilt: number) {
    const off = Math.abs(Math.atan2(Math.sin(me.angle - tilt), Math.cos(me.angle - tilt)))
    if (off > .82 || flip > 0) return fall()
    countSpin()
    if (off < .17 && combo.length) { points += 100; popup.extra = 'perfect' } else popup.extra = ''
    if (combo.length) {
      const total = Math.round(points) * combo.length
      status.score += total
      popup = { text: `+${total}`, extra: popup.extra, life: 1.8, color: '#fff2a8' }
      playTone(523, .1, .5); playTone(784, .22, .5, 'sine', .08)
    }
    combo = []; points = 0
    me.mode = 'ground'; me.angle = tilt
    spray(7, '#ffffff')
    playTone(95, .07, .6, 'triangle')
  }

  return {
    status,
    update(seconds, { pad }) {
      left = Math.max(0, left - seconds)
      popup.life -= seconds
      push += seconds
      extend(me.x + 3200)
      while (pieces.length > 4 && pieces[1].x + pieces[1].w < me.x - 1800) pieces.shift()
      const jump = press(pad, 'jump', 'a')
      const kick = press(pad, 'flip', 'x', 'b')

      if (me.mode === 'down') {
        me.rest -= seconds
        me.vx *= 1 - seconds * 1.2
        me.x += me.vx * seconds
        me.y = Math.max(ground(me.x), me.y - 700 * seconds)
        if (me.rest <= 0) { me.mode = 'ground'; me.y = ground(me.x); me.angle = Math.atan(slope(me.x)); me.vx = 260 }
      } else if (me.mode === 'ground') {
        const tilt = slope(me.x)
        const wanted = pad.x > .3 ? 640 : pad.x < -.3 ? 200 : 430
        me.vx += clamp(wanted - me.vx, -260, 330) * seconds - tilt * 620 * seconds
        me.vx = clamp(me.vx, 170, 920)
        const before = pieceAt(me.x)
        me.x += me.vx * seconds
        const fell = before.kind === 'kicker' && pieceAt(me.x) !== before
        if (fell || jump) {
          const lift = fell ? before.h * 1.8 / before.w : tilt
          me.vy = me.vx * lift + (jump ? 560 : pad.held('a') ? 240 : 0)
          me.y = (fell ? before.h : ground(me.x)) + 4
          me.angle = Math.atan(lift)
          me.mode = 'air'
          playTone(260, .06, .5, 'triangle')
        } else { me.y = ground(me.x); me.angle = Math.atan(slope(me.x)) }
      } else if (me.mode === 'rail') {
        const rail = pieceAt(me.x)
        me.x += me.vx * seconds
        points += 260 * seconds
        if (Math.random() < seconds * 50) spray(1, '#ffd166')
        me.angle = Math.sin(push * 14) * .05
        if (jump || rail.kind !== 'rail' || me.x > rail.x + rail.w - 30) { me.mode = 'air'; me.vy = jump ? 560 : 120; if (jump) playTone(260, .06, .5, 'triangle') }
      }
      if (me.mode === 'air') {
        const before = me.y
        me.vy -= GRAVITY * seconds
        me.x += me.vx * seconds
        me.y += me.vy * seconds
        const spin = Math.abs(pad.x) > .3 ? -pad.x * 6.4 : 0
        if (spin) { me.angle += spin * seconds; spun += spin * seconds } else {
          // Without touching the stick, the board looks for the ground.
          const wanted = Math.atan(slope(me.x + me.vx * .1))
          me.angle += Math.atan2(Math.sin(wanted - me.angle), Math.cos(wanted - me.angle)) * Math.min(1, seconds * 5)
        }
        if (kick && flip <= 0) { flip = .42; flips++ }
        if (flip > 0) { flip -= seconds; if (flip <= 0) { flip = 0; trick(flips % 2 ? 'kickflip' : 'heelflip', 220) } }
        if (pad.held('y')) grab += seconds
        const piece = pieceAt(me.x)
        const rail = BASE + piece.h
        const level = Math.abs(Math.atan2(Math.sin(me.angle), Math.cos(me.angle))) < .7
        if (piece.kind === 'rail' && me.vy < 0 && before >= rail - 4 && me.y <= rail && me.x > piece.x + 24 && me.x < piece.x + piece.w - 40 && level && flip <= 0) {
          countSpin(); trick('grind', 120); me.mode = 'rail'; me.y = rail; me.vx = Math.max(me.vx, 380); me.angle = 0
        } else if (me.y <= ground(me.x)) { me.y = ground(me.x); land(Math.atan(slope(me.x))) }
      }
      sparks = sparks.filter(spark => { spark.x += spark.vx * seconds; spark.y += spark.vy * seconds; spark.vy -= 700 * seconds; spark.life -= seconds; return spark.life > 0 })
      camera += (me.y * .55 - camera) * Math.min(1, seconds * 5)
      zoom += (clamp(1.06 - Math.max(0, me.y - 120) / 900, .74, 1.06) - zoom) * Math.min(1, seconds * 3)
      if (left <= 0 && me.mode !== 'air' && me.mode !== 'rail') { status.over = true; status.won = status.score >= GOAL }
    },
    draw(c, { width, height, say }) {
      const sky = c.createLinearGradient(0, 0, 0, height); sky.addColorStop(0, '#ff6a5a'); sky.addColorStop(.55, '#ff9f6e'); sky.addColorStop(1, '#ffd9a8')
      c.fillStyle = sky; c.fillRect(0, 0, width, height)
      c.fillStyle = '#ffe6bd'; c.beginPath(); c.arc(width * .72, 230 + camera * .1, 92, 0, 7); c.fill()
      for (const [pace, color, light, scale] of [[.1, '#c9536a', '#ff8a7a', .8], [.24, '#6a2c70', '#ffb86b', 1.15]] as const) {
        const span = buildings.length * 150 * scale
        for (const item of buildings) {
          const x = ((item.x * scale - me.x * pace) % span + span) % span - 220
          if (x > width) continue
          const tall = item.h * scale
          const y = 520 - tall + camera * pace
          c.fillStyle = color; c.fillRect(x, y, item.w * scale, height - y)
          c.fillStyle = light; for (let i = 0; i < 10; i++) if (item.lights >> i & 1) c.fillRect(x + 14 * scale + i % 3 * 26 * scale, y + 20 * scale + Math.floor(i / 3) * 34 * scale, 9 * scale, 14 * scale)
        }
      }
      const px = (x: number) => 420 + (x - me.x) * zoom
      const py = (y: number) => 520 - (y - camera) * zoom
      const from = me.x - 480 / zoom
      const to = me.x + 920 / zoom
      const outline = () => {
        c.beginPath(); c.moveTo(px(from), py(ground(from)))
        for (const piece of pieces) {
          if (piece.x > to || piece.x + piece.w < from) continue
          for (let i = 0; i <= 26; i++) { const x = piece.x + piece.w * i / 26; if (x >= from && x <= to) c.lineTo(px(x), py(ground(i === 26 ? x - .01 : x))) }
        }
        c.lineTo(px(to), py(ground(to)))
      }
      outline(); c.lineTo(px(to), height + 10); c.lineTo(px(from), height + 10); c.fillStyle = '#2b1540'; c.fill()
      outline(); c.strokeStyle = '#ff7ab0'; c.lineWidth = 6 * zoom; c.lineJoin = 'round'; c.stroke()
      c.fillStyle = '#ffffff12'
      for (let x = Math.floor(from / 130) * 130; x < to; x += 130) c.fillRect(px(x), py(Math.min(0, ground(x))) + 44 * zoom, 74 * zoom, 6 * zoom)
      for (const piece of pieces) {
        if (piece.x > to || piece.x + piece.w < from) continue
        if (piece.kind === 'rail') {
          c.strokeStyle = '#8b5fb0'; c.lineWidth = 7 * zoom; for (let x = piece.x + 60; x < piece.x + piece.w - 30; x += 130) { c.beginPath(); c.moveTo(px(x), py(0)); c.lineTo(px(x), py(piece.h)); c.stroke() }
          c.strokeStyle = '#ffd166'; c.lineWidth = 9 * zoom; c.lineCap = 'round'; c.beginPath(); c.moveTo(px(piece.x + 30), py(piece.h - 5)); c.lineTo(px(piece.x + piece.w - 30), py(piece.h - 5)); c.stroke()
        }
        if (piece.kind === 'kicker') {
          // The lip of the ramp, painted so that it is seen coming.
          c.strokeStyle = '#ffd166'; c.lineWidth = 9 * zoom; c.lineCap = 'round'; c.beginPath()
          for (let i = 0; i <= 6; i++) { const x = piece.x + piece.w * (.7 + i * .0498); c.lineTo(px(x), py(ground(x))) }
          c.stroke()
        }
      }
      for (const spark of sparks) { c.globalAlpha = clamp(spark.life * 2.5, 0, 1); c.fillStyle = spark.color; c.fillRect(px(spark.x), py(spark.y), 5, 5) }
      c.globalAlpha = 1

      // The skater of the cover.
      c.fillStyle = '#0003'; c.beginPath(); c.ellipse(px(me.x), py(ground(me.x)) + 6, clamp(52 - (me.y - ground(me.x)) * .1, 16, 52) * zoom, 6 * zoom, 0, 0, 7); c.fill()
      c.save(); c.translate(px(me.x), py(me.y)); c.scale(zoom * 1.12, zoom * 1.12)
      const down = me.mode === 'down'
      c.rotate(-me.angle)
      c.save()
      if (down) { c.translate(46, -4); c.rotate(.4) } else c.translate(0, flip > 0 ? -12 : -9)
      const roll = flip > 0 ? Math.cos((.42 - flip) / .42 * Math.PI * 2) : 1
      c.scale(1, Math.abs(roll) < .12 ? .12 : roll)
      c.strokeStyle = '#ffd166'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-40, -7); c.quadraticCurveTo(-32, 0, -26, 0); c.lineTo(26, 0); c.quadraticCurveTo(32, 0, 40, -7); c.stroke()
      c.fillStyle = '#fff'; for (const wheel of [-22, 22]) { c.beginPath(); c.arc(wheel, 6, 5, 0, 7); c.fill() } c.restore()
      const air = me.mode === 'air'
      const grabbing = air && grab > 0
      const crouch = down ? 0 : grabbing ? 22 : air ? 12 : me.mode === 'rail' ? 9 : 4 + Math.sin(push * 3) * 2
      if (down) { c.translate(-20, 22); c.rotate(-1.35) }
      c.strokeStyle = '#1c0f2b'; c.lineWidth = 12; c.lineJoin = 'round'
      const hip = -52 + crouch
      const lifted = flip > 0 ? -12 : 0
      c.beginPath(); c.moveTo(-19, -15 + lifted); c.lineTo(-20, -34 + crouch * .5); c.lineTo(-3, hip); c.lineTo(17, -34 + crouch * .5); c.lineTo(19, -15 + lifted); c.stroke()
      c.strokeStyle = '#e2436b'; c.lineWidth = 16; c.beginPath(); c.moveTo(-3, hip); c.lineTo(3 + crouch * .5, hip - 30); c.stroke()
      const shoulder = hip - 30
      c.strokeStyle = '#f0b48c'; c.lineWidth = 7; c.beginPath(); c.moveTo(3 + crouch * .5, shoulder); c.lineTo(-20, shoulder + (air ? -10 : 13)); c.lineTo(-33, shoulder + (air ? -22 : 24)); c.stroke()
      c.beginPath(); c.moveTo(3 + crouch * .5, shoulder); if (grabbing) { c.lineTo(27, shoulder + 25); c.lineTo(27, -14) } else { c.lineTo(24, shoulder + (air ? -6 : 13)); c.lineTo(38, shoulder + (air ? -18 : 9)) } c.stroke()
      c.fillStyle = '#f0b48c'; c.beginPath(); c.arc(7 + crouch * .6, shoulder - 18, 11, 0, 7); c.fill(); c.fillStyle = '#1c0f2b'; c.beginPath(); c.arc(7 + crouch * .6, shoulder - 20, 12, Math.PI, 0); c.fill(); c.fillRect(15 + crouch * .6, shoulder - 23, 13, 4)
      c.restore()

      c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = font(46); c.fillText(String(Math.round(status.score)), 40, 72)
      c.font = font(20, 500); c.fillText(`${say('goal')} ${GOAL}`, 42, 102)
      c.fillStyle = '#fff5'; c.fillRect(42, 114, 200, 7); c.fillStyle = '#fff2a8'; c.fillRect(42, 114, 200 * clamp(status.score / GOAL, 0, 1), 7)
      c.textAlign = 'center'; c.fillStyle = left < 10 ? '#7a1030' : '#fff'; c.font = font(50); c.fillText(String(Math.ceil(left)), width / 2, 74)
      c.lineJoin = 'round'; c.strokeStyle = '#2b1540'; c.fillStyle = '#fff'
      const print = (text: string, x: number, y: number, size: number, color: string) => { c.font = font(size); c.lineWidth = size / 5; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y) }
      if (combo.length || (air && (grab > .18 || Math.abs(spun) > 2))) {
        const names = [...combo, ...(grab > .18 ? ['grab'] : []), ...(Math.abs(spun) > 5 ? [spun > 0 ? 'backflip' : 'frontflip'] : [])].slice(-4).map(say).join(' + ')
        print(names, width / 2, height - 72, 30, '#fff')
        if (combo.length) print(`${Math.round(points)} × ${combo.length}`, width / 2, height - 34, 26, '#ffd166')
      } else if (popup.life > 0) {
        c.globalAlpha = clamp(popup.life * 2, 0, 1)
        print(popup.text.startsWith('+') ? popup.text : say(popup.text), width / 2, 190 - (1.8 - popup.life) * 18, 54, popup.color)
        if (popup.extra) print(say(popup.extra), width / 2, 232 - (1.8 - popup.life) * 18, 26, '#fff')
        c.globalAlpha = 1
      }
    },
  }
}
