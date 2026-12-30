import { playTone } from '../../gamepad/sounds'
import { bar, caption, clamp, font, pick, type Game } from './kit'

/* First person, in the dark: walls found by one ray per column. */
const SIZE = 19
const COLUMNS = 320
const FOV = .62
const FUSES = 4

/* Every match digs another station. All the corridors are connected. */
function dig() {
  const map = Array.from({ length: SIZE }, () => Array<number>(SIZE).fill(1))
  const steps = [[2, 0], [-2, 0], [0, 2], [0, -2]]
  const path = [[1, 1]]
  map[1][1] = 0
  while (path.length) {
    const [x, y] = path[path.length - 1]
    const open = steps.filter(([dx, dy]) => map[y + dy]?.[x + dx] === 1 && x + dx > 0 && y + dy > 0 && x + dx < SIZE - 1 && y + dy < SIZE - 1)
    if (!open.length) { path.pop(); continue }
    const [dx, dy] = open[Math.floor(Math.random() * open.length)]
    map[y + dy / 2][x + dx / 2] = 0
    map[y + dy][x + dx] = 0
    path.push([x + dx, y + dy])
  }
  // Rooms and shortcuts: nobody likes to walk back the whole way.
  for (const [rx, ry] of [[8, 8], [3, 12], [12, 4], [13, 13]]) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) map[ry + y][rx + x] = 0
  for (let i = 0; i < 26; i++) {
    const x = 1 + Math.floor(Math.random() * (SIZE - 2))
    const y = 1 + Math.floor(Math.random() * (SIZE - 2))
    if ((x + y) % 2) map[y][x] = 0
  }
  return map
}

/* Steps from every place to one point: guides the signal and the visitor. */
function distances(map: number[][], toX: number, toY: number) {
  const steps = Array.from({ length: SIZE }, () => Array<number>(SIZE).fill(Infinity))
  const queue = [[Math.floor(toX), Math.floor(toY)]]
  steps[queue[0][1]][queue[0][0]] = 0
  for (const [x, y] of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (map[y + dy]?.[x + dx] === 0 && steps[y + dy][x + dx] === Infinity) { steps[y + dy][x + dx] = steps[y][x] + 1; queue.push([x + dx, y + dy]) }
  }
  return steps
}

export function createSignal(): Game {
  const map = dig()
  const radio = { x: 9.5, y: 9.5 }
  const me = { x: 1.5, y: 1.5, angle: map[1][2] === 0 ? 0 : Math.PI / 2, step: 0 }
  const fromStart = distances(map, me.x, me.y)
  const places = [[17, 17], [17, 1], [1, 17], [13, 9]].map(([x, y]) => {
    // The closest open place to each corner.
    let best = { x: 9, y: 9, far: Infinity }
    for (let cy = 1; cy < SIZE - 1; cy++) for (let cx = 1; cx < SIZE - 1; cx++) {
      const far = Math.abs(cx - x) + Math.abs(cy - y)
      if (map[cy][cx] === 0 && fromStart[cy][cx] < Infinity && far < best.far) best = { x: cx, y: cy, far }
    }
    return { x: best.x + .5, y: best.y + .5, taken: false }
  })
  const other = { x: 0, y: 0, here: false, seen: false, lit: 0, wait: 6 }
  const depth = new Float32Array(COLUMNS)
  let time = 0
  let hearts = 3
  let battery = 1
  let focus = false
  let beep = 0
  let shock = 0
  let track = 0
  let guide = distances(map, me.x, me.y)
  let toGoal = guide
  let note = { key: 'signal0', left: 7 }
  let dot = 0
  const status = { score: 0, over: false, won: false }
  const found = () => places.filter(place => place.taken).length
  const solid = (x: number, y: number) => map[Math.floor(y)]?.[Math.floor(x)] !== 0

  function retarget() {
    const left = places.filter(place => !place.taken)
    const steps = distances(map, me.x, me.y)
    const goal = left.length ? left.reduce((best, item) => steps[Math.floor(item.y)][Math.floor(item.x)] < steps[Math.floor(best.y)][Math.floor(best.x)] ? item : best) : radio
    toGoal = distances(map, goal.x, goal.y)
  }
  retarget()

  function appear(min: number) {
    const spots: [number, number][] = []
    for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) if (guide[y][x] >= min && guide[y][x] < Infinity) spots.push([x, y])
    const spot = spots[Math.floor(Math.random() * spots.length)] as [number, number] | undefined
    if (!spot) return
    Object.assign(other, { x: spot[0] + .5, y: spot[1] + .5, here: true, lit: 0, wait: 0 })
  }
  function sight(x: number, y: number) {
    const far = Math.hypot(x - me.x, y - me.y)
    for (let i = .2; i < far; i += .12) if (solid(me.x + (x - me.x) * i / far, me.y + (y - me.y) * i / far)) return false
    return true
  }
  const turned = (x: number, y: number) => { const angle = Math.atan2(y - me.y, x - me.x) - me.angle; return Math.atan2(Math.sin(angle), Math.cos(angle)) }

  return {
    status,
    update(seconds, { pad }) {
      time += seconds; shock -= seconds; note.left -= seconds; track -= seconds; beep -= seconds
      const run = pad.held('a') || pad.rt > .4 ? 1.55 : 1
      me.angle += (pad.rx || pad.x) * 2.4 * seconds
      const side = (pad.rx ? pad.x : 0) + (pad.held('rb') ? 1 : 0) - (pad.held('lb') ? 1 : 0)
      const pace = 2.2 * run * seconds
      const dx = (Math.cos(me.angle) * -pad.y - Math.sin(me.angle) * side) * pace
      const dy = (Math.sin(me.angle) * -pad.y + Math.cos(me.angle) * side) * pace
      const room = .24
      if (!solid(me.x + dx + Math.sign(dx) * room, me.y - room) && !solid(me.x + dx + Math.sign(dx) * room, me.y + room)) me.x += dx
      if (!solid(me.x - room, me.y + dy + Math.sign(dy) * room) && !solid(me.x + room, me.y + dy + Math.sign(dy) * room)) me.y += dy
      const before = Math.floor(me.step / Math.PI)
      me.step += Math.hypot(dx, dy) * 5.2
      if (Math.floor(me.step / Math.PI) !== before) playTone(run > 1 ? 88 : 74, .05, .3, 'triangle')
      focus = (pad.held('x') || pad.held('b') || pad.lt > .4) && battery > .03
      battery = clamp(battery + (focus ? -.3 : .07) * seconds, 0, 1)

      if (track <= 0) { track = .3; guide = distances(map, me.x, me.y); retarget() }
      const steps = toGoal[Math.floor(me.y)][Math.floor(me.x)]
      if (beep <= 0) { beep = clamp(steps / 11, .16, 2.2); dot = .1; playTone(steps < 4 ? 1320 : 1040, .05, .22) }
      dot -= seconds

      for (const place of places) if (!place.taken && Math.hypot(place.x - me.x, place.y - me.y) < .55) {
        place.taken = true
        playTone(330, .1, .6, 'square'); playTone(660, .3, .5, 'sine', .1)
        note = { key: `signal${found()}`, left: 6 }
        if (!other.here) appear(9)
        track = 0
      }
      if (found() === FUSES && Math.hypot(radio.x - me.x, radio.y - me.y) < 1.1) { status.over = true; status.won = true }

      other.wait -= seconds
      if (other.here) {
        const far = Math.hypot(other.x - me.x, other.y - me.y)
        const angle = Math.abs(turned(other.x, other.y))
        other.seen = angle < FOV + .08 && sight(other.x, other.y)
        // It only walks while nobody looks at it.
        if (!other.seen) {
          other.lit = 0
          const cx = Math.floor(other.x)
          const cy = Math.floor(other.y)
          let goal = { x: me.x, y: me.y }
          if (guide[cy][cx] > 1) {
            const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].reduce((best, step) => (guide[cy + step[1]]?.[cx + step[0]] ?? Infinity) < guide[cy + best[1]][cx + best[0]] ? step : best, [0, 0])
            goal = { x: cx + next[0] + .5, y: cy + next[1] + .5 }
          }
          const long = Math.hypot(goal.x - other.x, goal.y - other.y) || 1
          const speed = (1 + found() * .28) * seconds
          other.x += (goal.x - other.x) / long * Math.min(long, speed)
          other.y += (goal.y - other.y) / long * Math.min(long, speed)
        } else if (focus && angle < .3 && far < 7) {
          other.lit += seconds
          if (other.lit > .8) { other.here = false; other.wait = pick(5, 9); playTone(190, .6, .5, 'sawtooth') }
        }
        if (far < .6) {
          hearts--
          shock = 1.1
          other.here = false; other.wait = 9
          playTone(60, .9, .8, 'sawtooth'); playTone(93, .9, .7, 'square')
          if (hearts <= 0) status.over = true
        }
      } else if (found() && other.wait < 0) appear(8)
      status.score = found() * 250 + (status.won ? 500 + hearts * 150 + Math.max(0, Math.round(300 - time)) * 2 : 0)
    },
    draw(c, { width, height, say }) {
      const strip = width / COLUMNS
      const bob = Math.sin(me.step) * 7
      const middle = height / 2 + bob
      const flick = .95 + Math.sin(time * 31) * .02 + (Math.sin(time * 1.7) > .97 ? -.4 : 0)
      const roof = c.createLinearGradient(0, 0, 0, middle); roof.addColorStop(0, '#171d24'); roof.addColorStop(1, '#020304')
      c.fillStyle = roof; c.fillRect(0, 0, width, middle)
      const ground = c.createLinearGradient(0, middle, 0, height); ground.addColorStop(0, '#030404'); ground.addColorStop(1, '#2a2a26')
      c.fillStyle = ground; c.fillRect(0, middle, width, height - middle)

      for (let i = 0; i < COLUMNS; i++) {
        const across = (i / COLUMNS * 2 - 1) * Math.tan(FOV)
        const rayX = Math.cos(me.angle) - Math.sin(me.angle) * across
        const rayY = Math.sin(me.angle) + Math.cos(me.angle) * across
        let mx = Math.floor(me.x)
        let my = Math.floor(me.y)
        const stepX = Math.sign(rayX) || 1
        const stepY = Math.sign(rayY) || 1
        const eachX = Math.abs(1 / rayX)
        const eachY = Math.abs(1 / rayY)
        let nextX = (stepX > 0 ? mx + 1 - me.x : me.x - mx) * eachX
        let nextY = (stepY > 0 ? my + 1 - me.y : me.y - my) * eachY
        let flat = false
        for (let guard = 0; guard < 60; guard++) {
          if (nextX < nextY) { mx += stepX; nextX += eachX; flat = false } else { my += stepY; nextY += eachY; flat = true }
          if (map[my]?.[mx] !== 0) break
        }
        const far = Math.max(.05, flat ? nextY - eachY : nextX - eachX)
        depth[i] = far
        const tall = height * .92 / far
        const hit = flat ? me.x + rayX * far : me.y + rayY * far
        const part = hit - Math.floor(hit)
        // The torch: brighter in the centre, and less with the distance.
        const beam = focus ? Math.exp(-across * across * 26) * 1.7 : Math.exp(-across * across * 3.6)
        const light = clamp(beam * flick * 1.5 / (1 + far * far * (focus ? .035 : .13)) + .035, 0, 1.15)
        const seam = part < .02 || part > .98 || Math.abs(part - .5) < .012
        const tint = (mx * 7 + my * 13) % 9 === 0 ? [168, 92, 74] : flat ? [128, 144, 150] : [104, 120, 130]
        const paint = (scale: number) => `rgb(${tint.map(value => Math.round(Math.min(255, value * light * scale))).join()})`
        const x = i * strip
        const top = middle - tall / 2
        c.fillStyle = paint(seam ? .5 : 1); c.fillRect(x, top, strip + .6, tall)
        c.fillStyle = paint(.55); c.fillRect(x, top + tall * .62, strip + .6, tall * .025); c.fillStyle = paint(.72); c.fillRect(x, top + tall * .645, strip + .6, tall * .355)
        c.fillStyle = paint(.35); c.fillRect(x, top + tall * .95, strip + .6, tall * .05); c.fillRect(x, top, strip + .6, tall * .03)
      }

      const things = [
        ...places.filter(place => !place.taken).map(place => ({ x: place.x, y: place.y, kind: 'fuse' as const })),
        { ...radio, kind: 'radio' as const },
        ...(other.here ? [{ x: other.x, y: other.y, kind: 'other' as const }] : []),
      ].map(thing => ({ ...thing, far: Math.hypot(thing.x - me.x, thing.y - me.y), turn: turned(thing.x, thing.y) })).sort((a, b) => b.far - a.far)
      for (const thing of things) {
        const flat = thing.far * Math.cos(thing.turn)
        if (Math.abs(thing.turn) > 1.2 || flat < .25) continue
        const x = width / 2 + Math.tan(thing.turn) / Math.tan(FOV) * width / 2
        const unit = height * .92 / flat
        c.save(); c.beginPath()
        // Only the columns with no wall in front.
        for (let i = Math.max(0, Math.floor((x - unit) / strip)); i < Math.min(COLUMNS, (x + unit) / strip); i++) if (depth[i] > flat) c.rect(i * strip, 0, strip + .6, height)
        c.clip(); c.translate(x, middle + unit / 2); c.scale(unit / 100, unit / 100)
        const light = clamp(1.7 / (1 + thing.far * thing.far * .1), .12, 1)
        if (thing.kind === 'fuse') {
          const glow = c.createRadialGradient(0, -26, 2, 0, -26, 34); glow.addColorStop(0, '#ff5a3daa'); glow.addColorStop(1, '#ff5a3d00'); c.fillStyle = glow; c.fillRect(-36, -62, 72, 72)
          c.fillStyle = '#c9d2d9'; c.fillRect(-6, -38 + Math.sin(time * 2) * 2, 12, 5); c.fillRect(-6, -19 + Math.sin(time * 2) * 2, 12, 5); c.fillStyle = '#ff6b4a'; c.fillRect(-5, -33 + Math.sin(time * 2) * 2, 10, 14)
        } else if (thing.kind === 'radio') {
          c.globalAlpha = light; c.fillStyle = '#4a3a2b'; c.fillRect(-32, -30, 64, 30); c.fillStyle = '#2c3a40'; c.fillRect(-26, -54, 52, 24); c.fillStyle = '#10181b'; c.fillRect(-22, -50, 26, 14); c.globalAlpha = 1
          c.fillStyle = found() === FUSES ? '#6dff9a' : '#ff4d3d'; c.beginPath(); c.arc(15, -44, 3 + (dot > 0 ? 1.5 : 0), 0, 7); c.fill(); c.strokeStyle = '#8fa3b5'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(20, -54); c.lineTo(28, -86); c.stroke()
        } else {
          // Tall, still, and without a face.
          const shiver = other.lit > 0 ? pick(-1.6, 1.6) : 0
          c.translate(shiver, 0)
          c.fillStyle = `rgba(${Math.round(18 + 22 * light)},${Math.round(20 + 24 * light)},${Math.round(24 + 28 * light)},1)`
          c.beginPath(); c.moveTo(-13, 0); c.lineTo(-11, -46); c.quadraticCurveTo(-18, -68, -7, -74); c.lineTo(7, -74); c.quadraticCurveTo(18, -68, 11, -46); c.lineTo(13, 0); c.fill()
          c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = c.fillStyle; c.beginPath(); c.moveTo(-13, -68); c.quadraticCurveTo(-23, -44, -18, -18); c.moveTo(13, -68); c.quadraticCurveTo(23, -44, 18, -18); c.stroke()
          c.fillStyle = `rgba(226,232,236,${.25 + light * .75})`; c.beginPath(); c.ellipse(0, -83, 7.5, 10, 0, 0, 7); c.fill()
          c.fillStyle = '#0a0c0e'; for (const eye of [-3, 3]) { c.beginPath(); c.ellipse(eye, -85, 1.7, 2.6, 0, 0, 7); c.fill() }
        }
        c.restore()
      }

      const near = other.here ? clamp(1 - Math.hypot(other.x - me.x, other.y - me.y) / 6, 0, 1) : 0
      const edge = c.createRadialGradient(width / 2, height / 2, 250, width / 2, height / 2, 760); edge.addColorStop(0, '#0000'); edge.addColorStop(1, near > .3 ? '#2a0508ee' : '#000d')
      c.fillStyle = edge; c.fillRect(0, 0, width, height)
      // Static on the radio: the closer it is, the more there is.
      const noise = Math.max(near * .3, shock > 0 ? shock : 0)
      if (noise > .03) for (let i = 0; i < 120 * noise + 20; i++) { c.fillStyle = `rgba(210,225,232,${Math.random() * noise * .5})`; c.fillRect(Math.random() * width, Math.random() * height, pick(20, 240), pick(1, 5)) }

      // The receiver.
      c.fillStyle = '#10161acc'; c.beginPath(); c.roundRect(28, height - 136, 246, 108, 12); c.fill()
      const steps = toGoal[Math.floor(me.y)][Math.floor(me.x)]
      const bars = clamp(Math.round(8 - steps / 3.4), 1, 8)
      for (let i = 0; i < 8; i++) { c.fillStyle = i < bars ? (i > 5 ? '#6dff9a' : '#ffc24d') : '#ffffff24'; const tall = 12 + i * 5; c.fillRect(46 + i * 19, height - 62 - tall, 13, tall) }
      c.fillStyle = dot > 0 ? '#ff4d3d' : '#5a1e19'; c.beginPath(); c.arc(240, height - 108, 9, 0, 7); c.fill()
      bar(c, 46, height - 50, 210, battery, battery < .25 ? '#ff5a4d' : '#dff2ff')
      c.textAlign = 'left'; c.font = font(32); c.fillStyle = '#ff8a6b'; c.fillRect(42, 40, 12, 24); c.fillStyle = '#fff'; c.fillText(`${found()}/${FUSES}`, 68, 63)
      for (let i = 0; i < 3; i++) { c.fillStyle = i < hearts ? '#ff5a4d' : '#ffffff2e'; c.save(); c.translate(156 + i * 38, 52); c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-22, -4, -10, -20, 0, -8); c.bezierCurveTo(10, -20, 22, -4, 0, 12); c.fill(); c.restore() }
      if (note.left > 0) caption(c, say(note.key), width / 2, height - 170)
    },
  }
}
