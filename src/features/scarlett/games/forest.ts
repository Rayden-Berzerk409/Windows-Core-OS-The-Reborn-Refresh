import { playTone } from '../../gamepad/sounds'
import { bar, clamp, createPress, createShade, font, pick, sequence, type Game } from './kit'

/* The way home through a forest where the shadows want the flame. */
const RUN = 330
const JUMP = 830
const GRAVITY = 2150
const END = 8200
const HOUSE = END - 330

interface Ground { x: number; w: number; y: number; floating: boolean }

/* Every gap fits in a jump: that is what limits its width and the height. */
function build() {
  const next = sequence(2023)
  const grounds: Ground[] = [{ x: -400, w: 1050, y: 560, floating: false }]
  const flies: { x: number; y: number }[] = [{ x: 420, y: 480 }, { x: 500, y: 455 }, { x: 580, y: 480 }]
  const thorns: { x: number; w: number; y: number }[] = []
  const shadows: { x: number; y: number }[] = []
  let x = 650
  let y = 560
  while (x < END - 900) {
    const up = next() < .5
    const height = clamp(y + (up ? -1 : 1) * (20 + next() * 66), 430, 600)
    const gap = 90 + next() * (height < y ? 60 : 85)
    x += gap
    const w = 300 + next() * 380
    y = height
    grounds.push({ x, w, y, floating: false })
    if (next() < .7) flies.push({ x: x - gap / 2, y: y - 130 })
    if (w > 420 && x > 1100) {
      const at = x + w * .45
      thorns.push({ x: at, w: 52 + next() * 34, y })
      if (next() < .6) flies.push({ x: at + 30, y: y - 135 })
    }
    if (x > 1500 && next() < .62) shadows.push({ x: x + w * .7, y: y - 110 - next() * 60 })
    if (next() < .4) {
      grounds.push({ x: x + 90, w: 170, y: y - 118, floating: true })
      flies.push({ x: x + 130, y: y - 170 }, { x: x + 175, y: y - 182 }, { x: x + 220, y: y - 170 })
    }
    x += w
  }
  grounds.push({ x: x + 90, w: END - x + 900, y: 540, floating: false })
  return { grounds, flies, thorns, shadows }
}

const level = build()
const scene = sequence(9)
const trees = Array.from({ length: 22 }, (_, index) => ({ x: (index + scene() * .8) / 22, w: 26 + scene() * 46, lean: scene() * 60 - 30 }))

export function createForest(): Game {
  const press = createPress()
  const shade = createShade(1280, 720)
  const hero = { x: 60, y: 560, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buffer: 0 }
  const flies = level.flies.map(fly => ({ ...fly, taken: false }))
  const shadows = level.shadows.map(item => ({ ...item, homeX: item.x, homeY: item.y, gone: false }))
  let sparks: { x: number; y: number; vx: number; vy: number; life: number; color: string }[] = []
  let last = { x: 60, y: 560 }
  let time = 0
  let flame = 1
  let safe = 0
  let flash = 9
  let camera = 0
  let caught = 0
  let banished = 0
  const status = { score: 0, over: false, won: false }

  const burst = (x: number, y: number, color: string, count: number) => {
    for (let i = 0; i < count; i++) sparks.push({ x, y, vx: pick(-190, 190), vy: pick(-240, 90), life: pick(.3, .9), color })
  }
  function lose(amount: number) {
    flame -= amount
    safe = 1.3
    burst(hero.x, hero.y - 40, '#ffb04d', 16)
    playTone(150, .3, .5, 'triangle')
  }

  return {
    status,
    update(seconds, { pad }) {
      time += seconds; safe -= seconds; flash += seconds
      const night = clamp(time / 95, 0, 1)
      flame -= (.017 + night * .02) * seconds
      hero.vx += (pad.x * RUN - hero.vx) * Math.min(1, seconds * (hero.ground ? 12 : 7))
      if (Math.abs(pad.x) > .2) hero.face = Math.sign(pad.x)
      hero.coyote = hero.ground ? .1 : hero.coyote - seconds
      hero.buffer = press(pad, 'jump', 'a', 'up') ? .13 : hero.buffer - seconds
      if (hero.buffer > 0 && hero.coyote > 0) { hero.vy = -JUMP; hero.ground = false; hero.buffer = 0; hero.coyote = 0; playTone(330, .09, .3, 'triangle') }
      // Letting the button go makes a shorter jump.
      const rising = hero.vy < 0 && !pad.held('a') && !pad.held('up')
      hero.vy = Math.min(1100, hero.vy + GRAVITY * (rising ? 1.9 : 1) * seconds)
      const before = hero.y
      hero.y += hero.vy * seconds
      hero.x = Math.max(-300, hero.x + hero.vx * seconds)
      hero.ground = false
      for (const ground of level.grounds) {
        if (hero.x < ground.x - 12 || hero.x > ground.x + ground.w + 12) continue
        if (hero.vy >= 0 && before <= ground.y + 8 && hero.y >= ground.y) {
          hero.y = ground.y; hero.vy = 0; hero.ground = true
          if (!ground.floating && hero.x > ground.x + 24 && hero.x < ground.x + ground.w - 24 && !level.thorns.some(thorn => Math.abs(thorn.x + thorn.w / 2 - hero.x) < 90)) last = { x: hero.x, y: ground.y }
        } else if (!ground.floating && before > ground.y + 8) {
          // The side of a cliff.
          hero.x = hero.x < ground.x + ground.w / 2 ? ground.x - 13 : ground.x + ground.w + 13
          hero.vx = 0
        }
      }
      if (hero.y > 860) { hero.x = last.x; hero.y = last.y; hero.vx = 0; hero.vy = 0; lose(.16) }
      if (safe <= 0 && level.thorns.some(thorn => hero.x > thorn.x - 8 && hero.x < thorn.x + thorn.w + 8 && hero.y > thorn.y - 20 && hero.y < thorn.y + 6)) { lose(.14); hero.vy = -480; hero.vx = -hero.face * 260 }

      if (press(pad, 'flash', 'x', 'b') && flash > .7 && flame > .1) {
        flash = 0; flame -= .05
        playTone(740, .3, .5); playTone(1110, .35, .4, 'sine', .05)
      }
      for (const shadow of shadows) {
        if (shadow.gone) continue
        const dx = hero.x - shadow.x
        const dy = hero.y - 40 - shadow.y
        const far = Math.hypot(dx, dy) || 1
        const near = far < 330
        shadow.x += (near ? dx / far * (92 + night * 40) : (shadow.homeX - shadow.x) * .8) * seconds
        shadow.y += (near ? dy / far * 80 : (shadow.homeY + Math.sin(time * 1.6 + shadow.homeX) * 26 - shadow.y) * .9) * seconds
        if (flash < .28 && far < 290) { shadow.gone = true; banished++; burst(shadow.x, shadow.y, '#b48cff', 26); playTone(210, .25, .4, 'sawtooth') }
        else if (far < 42 && safe <= 0) { lose(.2); hero.vx = -dx / far * -340 }
      }
      for (const fly of flies) if (!fly.taken && Math.hypot(fly.x - hero.x, fly.y - hero.y + 34) < 46) {
        fly.taken = true; caught++; flame = Math.min(1, flame + .075)
        burst(fly.x, fly.y, '#ffe27a', 9); playTone(600 + caught % 8 * 70, .1, .4)
      }
      if (Math.random() < seconds * 16) sparks.push({ x: hero.x + hero.face * 25, y: hero.y - 46, vx: pick(-14, 14), vy: pick(-70, -30), life: .7, color: '#ffc24d' })
      sparks = sparks.filter(spark => { spark.x += spark.vx * seconds; spark.y += spark.vy * seconds; spark.life -= seconds; return spark.life > 0 })
      camera += (clamp(hero.x - 460 + hero.face * 70, -200, END - 1100) - camera) * Math.min(1, seconds * 5)
      if (hero.x > HOUSE + 90 && hero.ground) { status.over = true; status.won = true }
      if (flame <= 0) { flame = 0; status.over = true }
      status.score = caught * 25 + banished * 40 + Math.round(clamp(hero.x / HOUSE, 0, 1) * 500) + (status.won ? 300 + Math.round(flame * 600) : 0)
    },
    draw(c, { width, height, say }) {
      const night = clamp(time / 95, 0, 1)
      const mix = (day: readonly number[], dark: readonly number[]) => `rgb(${day.map((value, i) => Math.round(value + (dark[i] - value) * night)).join()})`
      const sky = c.createLinearGradient(0, 0, 0, height)
      sky.addColorStop(0, mix([240, 178, 107], [16, 14, 44])); sky.addColorStop(.6, mix([170, 92, 104], [38, 26, 66])); sky.addColorStop(1, mix([70, 42, 74], [20, 14, 34]))
      c.fillStyle = sky; c.fillRect(0, 0, width, height)
      if (night > .35) for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${(night - .35) * (.5 + Math.sin(time * 2 + i) * .3)})`; c.fillRect((i * 197) % width, (i * 83) % 380, 2.5, 2.5) }
      c.fillStyle = '#ffe6b3'; c.beginPath(); c.arc(width * .66, 170 + night * 520, 74, 0, 7); c.fill()
      for (const [pace, color, base, scale] of [[.18, mix([132, 74, 92], [30, 21, 54]), 470, .6], [.42, mix([72, 40, 74], [21, 14, 38]), 530, 1]] as const) {
        c.fillStyle = color
        const span = 2100
        for (const [index, tree] of trees.entries()) {
          if (scale === 1 && index % 2) continue
          const x = ((tree.x * span - camera * pace) % span + span) % span - 300
          const w = tree.w * scale
          c.beginPath(); c.moveTo(x - w * .7, height); c.lineTo(x - w * .35, 0); c.lineTo(x + w * .35 + tree.lean * .2, 0); c.lineTo(x + w * .7, height); c.fill()
          c.save(); c.translate(x, 130 * scale + Math.abs(tree.lean)); c.rotate(tree.lean / 50); c.fillRect(0, -5, 110 * scale, 9 * scale); c.restore()
        }
        c.beginPath(); c.moveTo(0, height); for (let x = 0; x <= width; x += 40) c.lineTo(x, base + 70 + Math.sin((x + camera * pace) / 150) * 26); c.lineTo(width, height); c.fill()
      }
      c.save(); c.translate(-camera, 0)

      // The house, with its light on.
      c.fillStyle = '#3a2030'; c.fillRect(HOUSE, 400, 230, 142); c.fillStyle = '#5a2b34'; c.beginPath(); c.moveTo(HOUSE - 34, 404); c.lineTo(HOUSE + 115, 290); c.lineTo(HOUSE + 264, 404); c.fill(); c.fillRect(HOUSE + 170, 300, 30, 70)
      c.fillStyle = '#1b0f1b'; c.beginPath(); c.roundRect(HOUSE + 84, 446, 52, 96, 8); c.fill()
      for (const at of [24, 158]) { c.fillStyle = '#ffd98a'; c.fillRect(HOUSE + at, 446, 46, 42); c.fillStyle = '#3a2030'; c.fillRect(HOUSE + at + 21, 446, 4, 42); c.fillRect(HOUSE + at, 465, 46, 4) }

      for (const ground of level.grounds) {
        if (ground.x > camera + width + 40 || ground.x + ground.w < camera - 40) continue
        c.fillStyle = '#150d22'
        if (ground.floating) { c.beginPath(); c.roundRect(ground.x, ground.y, ground.w, 22, 11); c.fill(); c.fillStyle = '#3c5a3b'; c.beginPath(); c.roundRect(ground.x, ground.y - 3, ground.w, 10, 5); c.fill(); continue }
        c.beginPath(); c.moveTo(ground.x, ground.y); c.lineTo(ground.x + ground.w, ground.y); c.lineTo(ground.x + ground.w - 16, height); c.lineTo(ground.x + 16, height); c.fill()
        c.fillStyle = '#33503a'; c.beginPath(); c.roundRect(ground.x - 4, ground.y - 4, ground.w + 8, 15, 7); c.fill()
        c.fillStyle = '#4c7350'; for (let x = ground.x + 8; x < ground.x + ground.w - 8; x += 26) { c.beginPath(); c.moveTo(x, ground.y); c.lineTo(x + 4 + Math.sin(time * 2 + x) * 2, ground.y - 13); c.lineTo(x + 9, ground.y); c.fill() }
      }
      for (const thorn of level.thorns) {
        c.fillStyle = '#7d2947'
        for (let x = 0; x < thorn.w - 6; x += 15) { c.beginPath(); c.moveTo(thorn.x + x, thorn.y); c.lineTo(thorn.x + x + 9 + Math.sin(x) * 4, thorn.y - 30 - x % 4 * 3); c.lineTo(thorn.x + x + 17, thorn.y); c.fill() }
      }
      for (const fly of flies) if (!fly.taken) {
        const x = fly.x + Math.sin(time * 2 + fly.x) * 6
        const y = fly.y + Math.cos(time * 2.6 + fly.x) * 5
        c.fillStyle = '#ffe27a33'; c.beginPath(); c.arc(x, y, 17, 0, 7); c.fill(); c.fillStyle = '#fff3b8'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill()
      }

      // The traveller of the cover, with the lantern.
      if (safe <= 0 || Math.floor(time * 14) % 2) {
        const step = hero.ground ? Math.sin(hero.x / 17) * Math.min(1, Math.abs(hero.vx) / 160) : .7
        c.save(); c.translate(hero.x, hero.y); c.scale(hero.face, 1)
        c.strokeStyle = '#2b1a26'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -20); c.lineTo(-4 + step * 11, -2); c.moveTo(4, -20); c.lineTo(4 - step * 11, -2); c.stroke()
        c.fillStyle = '#a93330'; c.beginPath(); c.moveTo(-6, -52); c.lineTo(-26 - Math.abs(hero.vx) * .03, -14 + step * 3); c.lineTo(0, -16); c.fill()
        c.fillStyle = '#c7403d'; c.beginPath(); c.moveTo(-15, -14); c.quadraticCurveTo(-14, -56, 0, -58); c.quadraticCurveTo(14, -56, 15, -14); c.fill()
        c.fillStyle = '#f5dcc3'; c.beginPath(); c.arc(1, -62, 12, 0, 7); c.fill(); c.fillStyle = '#c7403d'; c.beginPath(); c.moveTo(-15, -60); c.quadraticCurveTo(-13, -80, 4, -80); c.quadraticCurveTo(15, -78, 14, -67); c.lineTo(-3, -67); c.fill()
        c.fillStyle = '#23334a'; c.fillRect(7, -63, 3, 4)
        c.strokeStyle = '#c7403d'; c.lineWidth = 6; c.beginPath(); c.moveTo(4, -44); c.lineTo(22, -52); c.stroke()
        c.strokeStyle = '#5e3b27'; c.lineWidth = 3; c.beginPath(); c.moveTo(25, -60); c.lineTo(25, -50); c.stroke()
        c.fillStyle = '#3a2a20'; c.beginPath(); c.roundRect(16, -51, 18, 24, 4); c.fill(); c.fillStyle = `rgba(255,226,122,${.35 + flame * .65})`; c.beginPath(); c.roundRect(19, -47, 12, 16, 3); c.fill(); c.restore()
      }
      c.restore()

      const lampX = hero.x + hero.face * 25 - camera
      const lampY = hero.y - 40
      const flicker = 1 + Math.sin(time * 11) * .02 + Math.sin(time * 23) * .015
      shade.begin(`rgba(9,5,22,${.18 + night * .72})`)
      shade.hole(lampX, lampY, (150 + flame * 290) * flicker)
      if (flash < .5) shade.hole(lampX, lampY, 620 * (1 - flash), 1 - flash)
      for (const fly of flies) if (!fly.taken && Math.abs(fly.x - camera - 640) < 760) shade.hole(fly.x - camera, fly.y, 60, .7)
      if (HOUSE < camera + 1500) shade.hole(HOUSE + 115 - camera, 470, 330, .95)
      shade.paint(c)
      const warm = c.createRadialGradient(lampX, lampY, 0, lampX, lampY, 120 + flame * 230); warm.addColorStop(0, '#ffb84d55'); warm.addColorStop(1, '#ffb84d00')
      c.fillStyle = warm; c.fillRect(lampX - 360, lampY - 360, 720, 720)
      if (flash < .4) { c.strokeStyle = `rgba(255,236,170,${1 - flash / .4})`; c.lineWidth = 10 * (1 - flash / .4); c.beginPath(); c.arc(lampX, lampY, flash * 740, 0, 7); c.stroke() }

      // The shadows are seen even in the dark: only their eyes shine.
      for (const shadow of shadows) {
        const x = shadow.x - camera
        if (shadow.gone || x < -80 || x > width + 80) continue
        c.save(); c.translate(x, shadow.y); c.fillStyle = '#0a0616e8'; c.beginPath(); c.arc(0, -4, 27, Math.PI, 0)
        for (let i = 0; i <= 6; i++) c.lineTo(27 - i * 9, 26 + Math.sin(time * 5 + i * 1.7) * 9 + (i % 2) * 10)
        c.fill(); c.fillStyle = '#c9a8ff'; const look = hero.x > shadow.x ? 3 : -3
        for (const eye of [-9, 9]) { c.beginPath(); c.ellipse(eye + look, -5, 4.5, 6.5, 0, 0, 7); c.fill() } c.restore()
      }
      for (const spark of sparks) { c.globalAlpha = clamp(spark.life * 1.6, 0, 1); c.fillStyle = spark.color; c.fillRect(spark.x - camera, spark.y, 4, 4) }
      c.globalAlpha = 1

      c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = font(20, 500); c.fillText(say('flame'), 40, 52); bar(c, 40, 64, 260, flame, flame < .28 ? '#ff5a4d' : '#ffc24d')
      c.fillStyle = '#fff'; c.font = font(30); c.fillText(String(caught), 72, 118); c.fillStyle = '#fff3b8'; c.beginPath(); c.arc(50, 108, 8, 0, 7); c.fill()
      // How much of the way is left.
      const part = clamp(hero.x / HOUSE, 0, 1)
      c.fillStyle = '#ffffff40'; c.fillRect(width / 2 - 200, 48, 400, 4); c.fillStyle = '#ffc24d'; c.fillRect(width / 2 - 200, 48, 400 * part, 4); c.beginPath(); c.arc(width / 2 - 200 + 400 * part, 50, 9, 0, 7); c.fill()
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(width / 2 + 208, 51); c.lineTo(width / 2 + 223, 37); c.lineTo(width / 2 + 238, 51); c.lineTo(width / 2 + 233, 51); c.lineTo(width / 2 + 233, 63); c.lineTo(width / 2 + 213, 63); c.lineTo(width / 2 + 213, 51); c.fill()
    },
  }
}
