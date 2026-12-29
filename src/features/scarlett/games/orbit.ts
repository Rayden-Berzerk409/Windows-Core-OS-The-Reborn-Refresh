import type { Game } from './GameScreen'

interface Body { x: number; y: number; vx: number; vy: number; r: number; hp: number; kind: 'rock' | 'ship' | 'life'; turn: number; wait: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; color: string }

const pick = (from: number, to: number) => from + Math.random() * (to - from)

/* Fly, shoot and survive; every wave comes faster. */
export function createOrbit(): Game {
  const stars = Array.from({ length: 120 }, () => ({ x: Math.random() * 1280, y: Math.random() * 720, z: pick(.3, 1) }))
  let ship = { x: 180, y: 360 }
  let bodies: Body[] = []
  let shots: { x: number; y: number; vx: number; vy: number; own: boolean }[] = []
  let sparks: Spark[] = []
  let time = 0
  let next = .6
  let reload = 0
  let lives = 3
  let safe = 2
  let energy = 1
  let shield = false
  const status = { score: 0, detail: '', over: false, won: false }

  const burst = (x: number, y: number, color: string, count: number) => {
    for (let i = 0; i < count; i++) sparks.push({ x, y, vx: pick(-260, 260), vy: pick(-260, 260), life: pick(.3, .8), color })
  }
  function hurt() {
    if (safe > 0 || shield) return
    lives--
    safe = 2
    burst(ship.x, ship.y, '#ffb04d', 34)
    if (lives <= 0) status.over = true
  }

  return {
    status,
    update(seconds, { width, height, pad }) {
      time += seconds
      safe -= seconds
      reload -= seconds
      next -= seconds
      status.score += seconds * 6
      ship = { x: Math.max(50, Math.min(width - 60, ship.x + pad.x * 520 * seconds)), y: Math.max(50, Math.min(height - 50, ship.y + pad.y * 520 * seconds)) }
      shield = (pad.held('b') || pad.held('x') || pad.lt > .4) && energy > .04
      energy = Math.max(0, Math.min(1, energy + (shield ? -.55 : .16) * seconds))
      if ((pad.held('a') || pad.rt > .4) && reload <= 0) { reload = .16; shots.push({ x: ship.x + 40, y: ship.y, vx: 1000, vy: 0, own: true }) }
      if (next <= 0) {
        next = Math.max(.32, 1.15 - time * .009)
        const chance = Math.random()
        const kind = chance > .97 ? 'life' : chance > .7 - Math.min(.3, time * .004) ? 'ship' : 'rock'
        const r = kind === 'rock' ? pick(22, 58) : 26
        bodies.push({ x: width + 80, y: pick(60, height - 60), vx: -pick(170, 320) - time * 2.2, vy: pick(-40, 40), r, hp: kind === 'rock' ? Math.ceil(r / 18) : 2, kind, turn: pick(0, 6), wait: pick(.6, 1.4) })
      }
      for (const body of bodies) {
        body.x += body.vx * seconds
        body.y += (body.kind === 'ship' ? Math.sin(time * 2.6 + body.turn) * 120 : body.vy) * seconds
        body.turn += body.kind === 'rock' ? seconds : 0
        body.wait -= seconds
        if (body.kind === 'ship' && body.wait < 0 && body.x > 420) {
          body.wait = 1.5
          const far = Math.hypot(ship.x - body.x, ship.y - body.y)
          shots.push({ x: body.x - 24, y: body.y, vx: (ship.x - body.x) / far * 430, vy: (ship.y - body.y) / far * 430, own: false })
        }
        if (Math.hypot(body.x - ship.x, body.y - ship.y) < body.r + 24) {
          if (body.kind === 'life') { lives = Math.min(5, lives + 1); burst(body.x, body.y, '#5cff9d', 20) } else { hurt(); burst(body.x, body.y, '#c4cbe0', 16) }
          body.hp = 0
        }
      }
      for (const shot of shots) {
        shot.x += shot.vx * seconds
        shot.y += shot.vy * seconds
        if (!shot.own) {
          if (Math.hypot(shot.x - ship.x, shot.y - ship.y) < (shield ? 52 : 24)) { hurt(); shot.x = -999 }
          continue
        }
        for (const body of bodies) if (body.hp > 0 && body.kind !== 'life' && Math.hypot(shot.x - body.x, shot.y - body.y) < body.r + 8) {
          shot.x = 9999
          burst(body.x - body.r / 2, body.y, '#ffd37a', 5)
          if (--body.hp <= 0) { status.score += body.kind === 'ship' ? 60 : 25; burst(body.x, body.y, body.kind === 'ship' ? '#ff7a59' : '#a9b4cf', 24) }
          break
        }
      }
      bodies = bodies.filter(body => body.hp > 0 && body.x > -90)
      shots = shots.filter(shot => shot.x > -20 && shot.x < width + 30 && shot.y > -20 && shot.y < height + 20)
      sparks = sparks.filter(spark => { spark.x += spark.vx * seconds; spark.y += spark.vy * seconds; spark.life -= seconds; return spark.life > 0 })
      for (const star of stars) { star.x -= star.z * 190 * seconds; if (star.x < 0) { star.x = width; star.y = Math.random() * height } }
      status.won = status.score >= 1500
    },
    draw(c, { width, height }) {
      const sky = c.createRadialGradient(width * .75, height * .25, 20, width * .6, height * .4, width * .8)
      sky.addColorStop(0, '#1c3f8f'); sky.addColorStop(1, '#050817')
      c.fillStyle = sky; c.fillRect(0, 0, width, height)
      c.fillStyle = '#e2643f44'; c.beginPath(); c.arc(width * .82, height * .2, 110, 0, 7); c.fill()
      for (const star of stars) { c.fillStyle = `rgba(255,255,255,${star.z * .8})`; c.fillRect(star.x, star.y, star.z * 6, star.z * 2) }
      for (const body of bodies) {
        c.save(); c.translate(body.x, body.y)
        if (body.kind === 'rock') {
          c.rotate(body.turn); c.fillStyle = '#7d89a6'; c.beginPath()
          for (let i = 0; i < 9; i++) c.lineTo(Math.cos(i * .698) * body.r * (.82 + (i * 7 % 4) * .07), Math.sin(i * .698) * body.r * (.82 + (i * 5 % 4) * .07))
          c.fill(); c.fillStyle = '#56617a'; c.beginPath(); c.arc(body.r * .2, body.r * .15, body.r * .3, 0, 7); c.fill()
        } else if (body.kind === 'ship') {
          c.fillStyle = '#ff5d4d'; c.beginPath(); c.moveTo(-34, 0); c.lineTo(20, -24); c.lineTo(10, 0); c.lineTo(20, 24); c.fill(); c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(-4, 0, 7, 0, 7); c.fill()
        } else { c.fillStyle = '#2ee07a'; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(-4, -12, 8, 24); c.fillRect(-12, -4, 24, 8) }
        c.restore()
      }
      for (const shot of shots) { c.fillStyle = shot.own ? '#7dffb0' : '#ff8a6b'; c.beginPath(); c.roundRect(shot.x - 14, shot.y - 3, shot.own ? 28 : 14, shot.own ? 6 : 14, 6); c.fill() }
      for (const spark of sparks) { c.globalAlpha = Math.min(1, spark.life * 2); c.fillStyle = spark.color; c.fillRect(spark.x, spark.y, 5, 5) }
      c.globalAlpha = 1
      if (!status.over && (safe <= 0 || Math.floor(time * 12) % 2)) {
        c.save(); c.translate(ship.x, ship.y)
        c.fillStyle = '#ffc83d'; c.beginPath(); c.moveTo(-34, -9); c.lineTo(-58 - Math.random() * 18, 0); c.lineTo(-34, 9); c.fill()
        c.fillStyle = '#e2643f'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-38, -30); c.lineTo(-24, 0); c.lineTo(-38, 30); c.fill()
        c.fillStyle = '#f2f5fb'; c.beginPath(); c.moveTo(44, 0); c.quadraticCurveTo(10, -22, -36, -13); c.lineTo(-36, 13); c.quadraticCurveTo(10, 22, 44, 0); c.fill()
        c.fillStyle = '#2b8bff'; c.beginPath(); c.arc(8, 0, 8, 0, 7); c.fill()
        if (shield) { c.strokeStyle = '#7dffb0'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 54, 0, 7); c.stroke() }
        c.restore()
      }
      c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '600 40px Bahnschrift, sans-serif'; c.fillText(String(Math.round(status.score)), 40, 68)
      for (let i = 0; i < lives; i++) { c.fillStyle = '#2ee07a'; c.beginPath(); c.moveTo(66 + i * 38, 100); c.lineTo(40 + i * 38, 90); c.lineTo(40 + i * 38, 110); c.fill() }
      c.fillStyle = '#ffffff33'; c.fillRect(40, height - 44, 220, 10); c.fillStyle = '#7dffb0'; c.fillRect(40, height - 44, 220 * energy, 10)
    },
  }
}
